import request from 'supertest';
import { afterEach, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { createDeps, narrate } from '../src/services.js';
import type { Deps, State } from '../src/types.js';

const deps: Deps = { rain: async () => ({ mm: 0, source: 'fallback' }), route: async (p) => [p] };
afterEach(() => vi.unstubAllGlobals());
const get = async (app: Parameters<typeof request>[0]): Promise<State> =>
  (await request(app).get('/api/state')).body;

it('dispatches and delivers', async () => {
  const { app, tick } = createApp(deps);
  for (let i = 0; i < 8; i++) await tick();
  expect((await get(app)).orders.every((o) => o.status === 'delivered')).toBe(true);
});
it('marks danger zones in heavy rain', async () => {
  const { app } = createApp(deps);
  const res = await request(app).post('/api/simulate/rain');
  expect((res.body as State).zones.some((z) => z.danger)).toBe(true);
});
it('releases and reassigns on breakdown', async () => {
  const { app, tick } = createApp(deps);
  await tick();
  const s: State = (await request(app).post('/api/simulate/breakdown')).body;
  const broken = s.vehicles.find((v) => v.status === 'broken');
  expect(broken).toBeDefined();
  expect(s.orders.some((o) => o.vehicleId === broken?.id)).toBe(false);
});
it('rejects bad input', async () => {
  const { app } = createApp(deps);
  expect((await request(app).post('/api/orders').send({ qty: -1 })).status).toBe(400);
  expect((await request(app).post('/api/simulate/nope')).status).toBe(404);
});
it('falls back when external services fail', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new Error('down')));
  const real = createDeps();
  expect((await real.rain()).source).toBe('fallback');
  expect(
    (
      await real.route([
        [12.9, 77.6],
        [13, 77.6],
      ])
    )[0].length,
  ).toBeGreaterThan(2);
  expect((await narrate('facts')).source).toBe('rules');
});
