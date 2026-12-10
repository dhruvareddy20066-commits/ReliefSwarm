import { km, post } from '../geo.js';
import type { Order, State, Warehouse } from '../types.js';
export function inventoryAgent(s: State, o: Order): Warehouse | undefined {
  return s.warehouses
    .filter((w) => w.stock[o.item] >= o.qty)
    .sort((a, b) => km(a.pos, o.pos) - km(b.pos, o.pos))[0];
}
export function releaseStock(s: State, o: Order): void {
  const w = s.warehouses.find((x) => x.id === o.warehouseId);
  if (!w) return;
  w.stock[o.item] += o.qty;
  post(s, 'Inventory Agent', `Returned ${o.qty} ${o.item} to ${w.name}`);
}
