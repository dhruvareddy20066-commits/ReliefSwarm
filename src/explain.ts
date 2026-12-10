import type { LogEntry, State } from './types.js';
const rules: Record<string, string> = {
  'Weather Sentinel':
    'A zone is dangerous when its risk score (rain times vulnerability) reaches 60.',
  'Order Coordinator': 'Orders are ranked by severity, then people affected and waiting time.',
  'Inventory Agent': 'Stock comes from the nearest warehouse that can supply the whole quantity.',
  'Fleet Tracker': 'The nearest idle vehicle with over 20% fuel and enough capacity is chosen.',
  'Route Planner': 'Routes through road blocks or avoidable danger zones are rejected.',
  'Delivery Agent':
    'A delivery is re-routed when its route turns unsafe, or held if no safe route exists.',
  Commander:
    'Orders are handled in priority order and held when stock, vehicle or safe route is missing.',
};
export function decisionFacts(s: State, entry: LogEntry): string {
  const o = s.orders.find((x) => entry.message.split(/\W+/).includes(x.id));
  const detail = o
    ? ` Order ${o.id}: ${o.qty} ${o.item}, severity ${o.severity}, ${o.people} people.`
    : '';
  return `${entry.agent} decided: ${entry.message}. Rule: ${rules[entry.agent] ?? ''}${detail}`;
}
