import { post } from '../geo.js';
import type { State } from '../types.js';
export function weatherSentinel(s: State, mm: number): void {
  for (const z of s.zones) {
    const risk = Math.min(100, Math.round((mm + s.rainBoost) * z.vulnerability * 4));
    const danger = risk >= 60;
    if (danger !== z.danger)
      post(
        s,
        'Weather Sentinel',
        `${z.name} ${danger ? 'marked DANGER' : 'cleared'} (risk ${risk})`,
      );
    Object.assign(z, { risk, danger });
  }
}
