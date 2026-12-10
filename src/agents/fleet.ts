import { km } from '../geo.js';
import type { Point, State, Vehicle } from '../types.js';
export const fleetTracker = (s: State, load: number, near: Point): Vehicle | undefined =>
  s.vehicles
    .filter((v) => v.status === 'idle' && v.fuel > 20 && v.capacity >= load)
    .sort((a, b) => km(a.pos, near) - km(b.pos, near))[0];
