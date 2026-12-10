import express, { type Express } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { z } from 'zod';
import { commander } from './agents/commander.js';
import { abort } from './agents/delivery.js';
import { createState } from './data.js';
import { decisionFacts } from './explain.js';
import { post } from './geo.js';
import { narrate } from './services.js';
import type { Deps, State } from './types.js';

const orderSchema = z.object({
  place: z.string().trim().min(2).max(80),
  pos: z.tuple([z.number().min(12.7).max(13.2), z.number().min(77.3).max(77.9)]),
  item: z.enum(['food', 'water', 'medicine', 'blankets']),
  qty: z.number().int().min(1).max(500),
  severity: z.number().int().min(1).max(5),
  people: z.number().int().min(1).max(100000),
});
const eventSchema = z.enum(['rain', 'block', 'surge', 'breakdown', 'reset']);

export function createApp(deps: Deps): { app: Express; tick: () => Promise<void> } {
  let state: State = createState();
  let queue: Promise<unknown> = Promise.resolve();
  let report: { key: string; value: ReturnType<typeof narrate> } | undefined;
  // All state changes run one at a time, so a tick never overlaps a simulation event.
  const run = <T>(fn: () => T | Promise<T>): Promise<T> => {
    const next = queue.then(fn);
    queue = next.catch(() => undefined);
    return next;
  };
  const tick = (): Promise<void> => run(() => commander(state, deps));
  const addOrder = (o: z.infer<typeof orderSchema>): void => {
    state.orders.push({
      ...o,
      id: `o${state.orders.length + 1}`,
      createdAt: Date.now(),
      status: 'pending',
    });
  };
  const simulate: Record<z.infer<typeof eventSchema>, () => void> = {
    rain: () => {
      state.rainBoost = 25;
    },
    block: () => {
      state.blocks.push({
        pos: ((p) => p?.[Math.floor(p.length / 2)] ?? [12.95, 77.65])(
          state.orders.find((o) => o.status === 'assigned')?.path,
        ),
        radiusKm: 0.4,
      });
    },
    surge: () =>
      state.zones.forEach((zn) =>
        addOrder({
          place: `${zn.name} camp`,
          pos: zn.pos,
          item: 'medicine',
          qty: 40,
          severity: 4,
          people: 400,
        }),
      ),
    breakdown: () => {
      const v =
        state.vehicles.find((x) => x.status === 'delivering') ??
        state.vehicles.find((x) => x.status === 'idle');
      if (!v) return;
      v.status = 'broken';
      const o = state.orders.find((x) => x.id === v.orderId);
      if (o) abort(state, o, v, `${v.id} broke down`);
    },
    reset: () => {
      state = createState();
    },
  };
  const app = express();
  app.set('trust proxy', 1); // Cloud Run proxy: rate limit by real client IP
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: { imgSrc: ["'self'", 'data:', 'https://*.basemaps.cartocdn.com'] },
      },
    }),
  );
  app.use(express.static('web/dist'));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 120 }), express.json({ limit: '10kb' }));
  app.get('/api/state', (_req, res) => {
    res.json(state);
  });
  app.post('/api/orders', async (req, res) => {
    const body = orderSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.issues });
      return;
    }
    await run(() => addOrder(body.data));
    await tick();
    res.status(201).json(state.orders.at(-1));
  });
  app.post('/api/simulate/:event', async (req, res) => {
    const event = eventSchema.safeParse(req.params.event);
    if (!event.success) {
      res.status(404).json({ error: 'unknown event' });
      return;
    }
    await run(() => {
      simulate[event.data]();
      post(state, 'Commander', `Simulated event: ${event.data}`);
    });
    await tick();
    res.json(state);
  });
  const explained = new Map<string, ReturnType<typeof narrate>>();
  app.get('/api/explain/:seq', async (req, res) => {
    const entry = state.log.find((l) => l.seq === Number(req.params.seq));
    if (!entry) {
      res.status(404).json({ error: 'decision no longer in the log' });
      return;
    }
    const key = `${entry.at}:${entry.seq}`;
    if (explained.size > 200) explained.clear();
    const value =
      explained.get(key) ??
      narrate(decisionFacts(state, entry), 'Explain this decision in 2 plain sentences (ids starting with v are vehicles, o are orders');
    explained.set(key, value);
    res.json(await value);
  });
  app.get('/api/report', async (_req, res) => {
    const count = (s: string): number => state.orders.filter((o) => o.status === s).length;
    const facts = `Danger zones: ${
      state.zones
        .filter((zn) => zn.danger)
        .map((zn) => zn.name)
        .join(', ') || 'none'
    }. Orders delivered ${count('delivered')}, en route ${count('assigned')}, held ${count('held')}. Weather data: ${state.weather}.`;
    if (report?.key !== facts) report = { key: facts, value: narrate(facts) };
    res.json(await report.value);
  });
  return { app, tick };
}
