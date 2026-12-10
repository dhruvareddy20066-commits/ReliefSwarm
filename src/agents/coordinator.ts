import type { Order } from '../types.js';
export const priority = (o: Order, now: number): number =>
  o.severity * 100 + Math.min(o.people, 1000) / 5 + ((now - o.createdAt) / 60000) * 2;
export const orderCoordinator = (orders: Order[], now = Date.now()): Order[] =>
  orders
    .filter((o) => o.status === 'pending' || o.status === 'held')
    .sort((a, b) => priority(b, now) - priority(a, now));
