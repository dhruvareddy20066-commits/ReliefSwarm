import { post } from '../geo.js';
import type { Deps, State } from '../types.js';
import { orderCoordinator } from './coordinator.js';
import { deliveryAgent } from './delivery.js';
import { fleetTracker } from './fleet.js';
import { inventoryAgent } from './inventory.js';
import { routePlanner } from './route.js';
import { weatherSentinel } from './weather.js';

export async function commander(s: State, deps: Deps): Promise<void> {
  const { mm, source } = await deps.rain();
  s.weather = source;
  weatherSentinel(s, mm);
  await deliveryAgent(s, deps);
  for (const o of orderCoordinator(s.orders)) {
    const hold = (reason: string): void => {
      if (o.reason !== reason) post(s, 'Commander', `${o.id} held: ${reason}`);
      Object.assign(o, { status: 'held', reason });
    };
    const w = inventoryAgent(s, o);
    if (!w) {
      hold('stock shortage');
      continue;
    }
    const v = fleetTracker(s, o.qty, w.pos);
    if (!v) {
      hold('no vehicle with enough capacity and fuel');
      continue;
    }
    const path = await routePlanner(s, deps, [v.pos, w.pos, o.pos]);
    if (!path) {
      hold('no safe route');
      continue;
    }
    w.stock[o.item] -= o.qty;
    Object.assign(o, {
      status: 'assigned',
      reason: undefined,
      vehicleId: v.id,
      warehouseId: w.id,
      path,
    });
    Object.assign(v, { status: 'delivering', orderId: o.id });
    post(
      s,
      'Order Coordinator',
      `${o.id} picked first: severity ${o.severity}, ${o.people} people`,
    );
    post(s, 'Inventory Agent', `Reserved ${o.qty} ${o.item} at ${w.name}, nearest with stock`);
    post(s, 'Fleet Tracker', `${v.id} chosen: idle, fuelled, capacity ${v.capacity}`);
    post(s, 'Route Planner', `${o.id} route avoids blocks and avoidable danger zones`);
    post(s, 'Commander', `${v.id} dispatched via ${w.name} for ${o.id}`);
  }
}
