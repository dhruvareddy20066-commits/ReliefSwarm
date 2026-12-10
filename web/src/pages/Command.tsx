import { animate } from 'framer-motion';
import L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import type { State } from '../../../src/types';
import { api, type PageProps } from '../api';

function Kpi({ label, value }: { label: string; value: number }) {
  const [shown, setShown] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    const run = animate(last.current, value, { onUpdate: (n) => setShown(Math.round(n)) });
    last.current = value;
    return () => run.stop();
  }, [value]);
  return (
    <div className="glass">
      <div className="text-3xl font-bold text-cyan-300">{shown}</div>
      {label}
    </div>
  );
}
function LiveMap({ state }: { state: State }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const layer = useRef(L.layerGroup());
  const trucks = useRef(new Map<string, L.Marker>());
  useEffect(() => {
    const m = L.map(box.current as HTMLDivElement).setView([12.97, 77.62], 11);
    L.tileLayer(`https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=${import.meta.env.VITE_CARTO_API_KEY}`, {
      attribution: '© OpenStreetMap contributors © CARTO',
    }).addTo(m);
    layer.current.addTo(m);
    map.current = m;
    const markers = trucks.current;
    return () => {
      markers.clear();
      m.remove();
    };
  }, []);
  useEffect(() => {
    const g = layer.current.clearLayers();
    state.zones.forEach((z) =>
      L.circle(z.pos, {
        radius: z.radiusKm * 1000,
        color: z.danger ? '#f87171' : '#a78bfa',
        className: z.danger ? 'pulse' : '',
      })
        .bindTooltip(`${z.name}: ${z.danger ? 'DANGER' : 'safe'}, risk ${z.risk}`)
        .addTo(g),
    );
    state.blocks.forEach((b) =>
      L.circle(b.pos, { radius: b.radiusKm * 1000, color: '#fbbf24' })
        .bindTooltip('Road blocked')
        .addTo(g),
    );
    state.warehouses.forEach((w) =>
      L.circleMarker(w.pos, { color: '#a78bfa', radius: 9 })
        .bindTooltip(`Warehouse: ${w.name}`)
        .addTo(g),
    );
    state.orders.forEach((o) => {
      L.circleMarker(o.pos, { color: '#fbbf24', radius: 5 })
        .bindTooltip(`Shelter: ${o.place} (${o.status})`)
        .addTo(g);
      if (o.path) L.polyline(o.path, { color: '#22d3ee' }).addTo(g);
    });
    state.vehicles.forEach((v) => {
      let marker = trucks.current.get(v.id);
      if (!marker) {
        marker = L.marker(v.pos, {
          icon: L.divIcon({ className: 'veh', iconSize: [16, 16] }),
          title: v.id,
        }).addTo(map.current as L.Map);
        trucks.current.set(v.id, marker);
      }
      marker.setLatLng(v.pos).bindTooltip(`Vehicle ${v.id}: ${v.status}`);
    });
  }, [state]);
  return (
    <div
      ref={box}
      className="glass isolate h-96"
      role="region"
      aria-label="Live map of Bengaluru relief operations"
    />
  );
}
export default function Command({ state }: PageProps) {
  const [report, setReport] = useState('');
  const count = (s: string) => state.orders.filter((o) => o.status === s).length;
  const load = () =>
    api<{ text: string; source: string }>('report').then(
      (r) => setReport(`${r.text} (${r.source})`),
      (e: Error) => setReport(e.message),
    );
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Delivered" value={count('delivered')} />
        <Kpi label="En route" value={count('assigned')} />
        <Kpi label="Waiting or held" value={count('pending') + count('held')} />
        <Kpi label="Danger zones" value={state.zones.filter((z) => z.danger).length} />
      </div>
      <LiveMap state={state} />
      <section className="glass space-y-2">
        <button className="btn" onClick={() => void load()}>
          Write situation report
        </button>
        <p aria-live="polite">{report}</p>
      </section>
      <section className="glass">
        <h2 className="font-semibold">Agent activity</h2>
        <ul className="max-h-60 overflow-auto text-sm">
          {state.log.length ? (
            [...state.log].reverse().map((l) => (
              <li key={l.seq}>
                <b className="text-violet-300">{l.agent}:</b> {l.message}
              </li>
            ))
          ) : (
            <li>No agent messages yet.</li>
          )}
        </ul>
      </section>
    </>
  );
}
