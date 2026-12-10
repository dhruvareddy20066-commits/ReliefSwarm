import type { Order, State, Zone } from './types.js';
const zone = (id: string, name: string, lat: number, lng: number, vulnerability: number): Zone => ({
  id,
  name,
  pos: [lat, lng],
  radiusKm: 1.5,
  vulnerability,
  risk: 0,
  danger: false,
});
const order = (
  id: string,
  place: string,
  lat: number,
  lng: number,
  item: Order['item'],
  qty: number,
  severity: number,
  people: number,
): Order => ({
  id,
  place,
  pos: [lat, lng],
  item,
  qty,
  severity,
  people,
  createdAt: Date.now(),
  status: 'pending',
});
/** Simulated Bengaluru flood scenario. */
export const createState = (): State => ({
  zones: [
    zone('z1', 'Bellandur', 12.926, 77.676, 1),
    zone('z2', 'Silk Board', 12.917, 77.623, 0.8),
    zone('z3', 'Hebbal', 13.036, 77.597, 0.6),
  ],
  warehouses: [
    {
      id: 'w1',
      name: 'Koramangala Depot',
      pos: [12.935, 77.624],
      stock: { food: 500, water: 800, medicine: 120, blankets: 200 },
    },
    {
      id: 'w2',
      name: 'Yeshwanthpur Depot',
      pos: [13.028, 77.54],
      stock: { food: 700, water: 600, medicine: 200, blankets: 300 },
    },
  ],
  vehicles: [
    { id: 'v1', pos: [12.94, 77.62], capacity: 300, fuel: 90, status: 'idle' },
    { id: 'v2', pos: [13.02, 77.55], capacity: 500, fuel: 75, status: 'idle' },
    { id: 'v3', pos: [12.97, 77.6], capacity: 200, fuel: 60, status: 'idle' },
  ],
  orders: [
    order('o1', 'Bellandur shelter', 12.93, 77.678, 'water', 200, 5, 650),
    order('o2', 'Hebbal shelter', 13.04, 77.592, 'food', 150, 3, 300),
  ],
  blocks: [],
  rainBoost: 0,
  weather: 'fallback',
  log: [],
  seq: 0,
});
