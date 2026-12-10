import type { Hazard, Point, State } from './types.js';
export const km = (a: Point, b: Point): number =>
  Math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 108);
export const post = (s: State, agent: string, message: string): void => {
  s.log = [...s.log, { seq: ++s.seq, at: Date.now(), agent, message }].slice(-100);
};
export const inside = (p: Point, h: Hazard): boolean => km(p, h.pos) <= h.radiusKm;
