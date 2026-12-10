import type { Deps, Point } from './types.js';
async function getJson(url: string, init: RequestInit = {}): Promise<unknown> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
const line = (stops: Point[]): Point[] =>
  stops.slice(1).flatMap((b, i) => {
    const a = stops[i];
    return Array.from({ length: 21 }, (_, k): Point => [
      a[0] + ((b[0] - a[0]) * k) / 20,
      a[1] + ((b[1] - a[1]) * k) / 20,
    ]);
  });
export function createDeps(): Deps {
  let cached: { at: number; value: Awaited<ReturnType<Deps['rain']>> } | undefined;
  const routes = new Map<string, Point[][]>();
  return {
    async rain() {
      if (cached && Date.now() - cached.at < 600_000) return cached.value;
      let value: Awaited<ReturnType<Deps['rain']>> = { mm: 5, source: 'fallback' };
      try {
        const d = (await getJson(
          'https://api.open-meteo.com/v1/forecast?latitude=12.97&longitude=77.59&current=precipitation',
        )) as { current?: { precipitation?: number } };
        const mm = d.current?.precipitation;
        if (typeof mm === 'number') value = { mm, source: 'live' };
            } catch (e) {
        console.warn('Weather failed:', String(e));
      }
      cached = { at: Date.now(), value };
      return value;
    },
    async route(stops) {
      const key = stops.map((p) => p.map((n) => n.toFixed(3)).join()).join(';');
      const hit = routes.get(key);
      if (hit) return hit;
      try {
        const coords = stops.map(([lat, lng]) => `${lng},${lat}`).join(';');
        const d = (await getJson(
          `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&alternatives=true`,
        )) as { routes: { geometry: { coordinates: [number, number][] } }[] };
        const found = d.routes.map((r) =>
          r.geometry.coordinates.map(([lng, lat]): Point => [lat, lng]),
        );
        if (routes.size > 200) routes.clear();
        routes.set(key, found);
        return found;
      } catch {
        return [line(stops)];
      }
    },
  };
}
/** Gemini only words the report; all decisions are made by the agents. */
export async function narrate(
  facts: string,
  task = 'Write a 3-sentence disaster situation report',
): Promise<{ text: string; source: 'gemini' | 'rules' }> {
  const { GEMINI_API_KEY: key, GEMINI_MODEL: model } = process.env;
  if (key && model) {
    try {
      const d = (await getJson(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `${task} from these facts only:\n${facts}`,
                  },
                ],
              },
            ],
          }),
        },
      )) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = d.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return { text, source: 'gemini' };
    } catch {
      /* fall through to rules */
    }
  }
  return { text: facts, source: 'rules' };
}
