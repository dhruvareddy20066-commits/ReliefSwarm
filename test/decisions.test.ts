import request from 'supertest';
import { afterEach, expect, it, vi } from 'vitest';
import { commander } from '../src/agents/commander.js';
import { createApp } from '../src/app.js';
import { createState } from '../src/data.js';
import { narrate } from '../src/services.js';
import type { Deps, Point } from '../src/types.js';

const deps: Deps = { rain: async () => ({ mm: 0, source: 'fallback' }), route: async (p) => [p] };
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('holds orders when stock is short', async () => {
  const s = createState();
  s.warehouses.forEach((w) => (w.stock = { food: 0, water: 0, medicine: 0, blankets: 0 }));
  await commander(s, deps);
  expect(s.orders.every((o) => o.status === 'held' && o.reason === 'stock shortage')).toBe(true);
});
it('picks the route that avoids a road block', async () => {
  const s = createState();
  const block: Point = [12.8, 77.4];
  s.blocks.push({ pos: block, radiusKm: 1 });
  await commander(s, { ...deps, route: async (p) => [[p[0], block, ...p.slice(1)], p] });
  const sent = s.orders.filter((o) => o.status === 'assigned');
  expect(sent.length).toBeGreaterThan(0);
  expect(sent.every((o) => !o.path?.includes(block))).toBe(true);
});
it('holds and keeps stock when no route is safe', async () => {
  const s = createState();
  const before = structuredClone(s.warehouses);
  s.blocks.push({ pos: [12.97, 77.6], radiusKm: 100 });
  await commander(s, deps);
  expect(s.orders.every((o) => o.reason === 'no safe route')).toBe(true);
  expect(s.warehouses).toEqual(before);
});
it('explains a decision with rules when there is no key', async () => {
  vi.stubEnv('GEMINI_API_KEY', '');
  const { app, tick } = createApp(deps);
  await tick();
  const log = (await request(app).get('/api/state')).body.log as { seq: number }[];
  const res = await request(app).get(`/api/explain/${log[0].seq}`);
  expect(res.body.source).toBe('rules');
  expect(res.body.text).toContain('Rule:');
  expect((await request(app).get('/api/explain/9999')).status).toBe(404);
});
it('uses the Gemini reply when available', async () => {
  vi.stubEnv('GEMINI_API_KEY', 'test');
  vi.stubEnv('GEMINI_MODEL', 'test-model');
  const reply = { candidates: [{ content: { parts: [{ text: 'Because.' }] } }] };
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify(reply)));
  expect(await narrate('facts')).toEqual({ text: 'Because.', source: 'gemini' });
});
