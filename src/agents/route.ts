import { inside } from '../geo.js';
import type { Deps, Point, State } from '../types.js';
/** Blocks always apply. A danger zone is tolerated only if the trip must start or end inside it. */
export function isSafe(s: State, path: Point[], stops: Point[]): boolean {
  const hazards = [
    ...s.blocks,
    ...s.zones.filter((z) => z.danger && !stops.some((p) => inside(p, z))),
  ];
  return !path.some((p) => hazards.some((h) => inside(p, h)));
}
export async function routePlanner(
  s: State,
  deps: Deps,
  stops: Point[],
): Promise<Point[] | undefined> {
  return (await deps.route(stops)).find((path) => isSafe(s, path, stops));
}
