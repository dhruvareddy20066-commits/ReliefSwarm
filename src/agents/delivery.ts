import { post } from '../geo.js';
import type { Deps, Order, State, Vehicle } from '../types.js';
import { releaseStock } from './inventory.js';
import { isSafe, routePlanner } from './route.js';

export function abort(s: State, o: Order, v: Vehicle, reason: string): void {
  releaseStock(s, o);
  Object.assign(o, {
    status: 'held',
    reason,
    vehicleId: undefined,
    warehouseId: undefined,
    path: undefined,
  });
  v.orderId = undefined;
  if (v.status !== 'broken') v.status = 'idle';
  post(s, 'Delivery Agent', `${o.id} held: ${reason}`);
}
export async function deliveryAgent(s: State, deps: Deps): Promise<void> {
  for (const v of s.vehicles.filter((x) => x.status === 'delivering')) {
    const o = s.orders.find((x) => x.id === v.orderId);
    if (!o?.path) continue;
    if (!isSafe(s, o.path, [v.pos, o.pos])) {
      const path = await routePlanner(s, deps, [v.pos, o.pos]);
      if (!path) {
        abort(s, o, v, 'no safe route');
        continue;
      }
      o.path = path;
      post(s, 'Delivery Agent', `${v.id} re-routed for ${o.id}`);
    }
    const step = Math.min(o.path.length - 1, Math.max(1, Math.ceil(o.path.length / 8)));
    o.path = o.path.slice(step);
    v.pos = o.path[0] ?? o.pos;
    v.fuel = Math.max(0, v.fuel - 2);
    if (o.path.length <= 1) {
      Object.assign(o, { status: 'delivered', path: undefined });
      Object.assign(v, { status: 'idle', orderId: undefined });
      post(s, 'Delivery Agent', `${v.id} delivered ${o.id} to ${o.place}`);
    }
  }
}
