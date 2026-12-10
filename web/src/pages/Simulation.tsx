import { useState } from 'react';
import { api, type PageProps } from '../api';

const events = [
  ['rain', 'Heavy Rain'],
  ['block', 'Road Blocked'],
  ['surge', 'Demand Surge'],
  ['breakdown', 'Vehicle Breakdown'],
  ['reset', 'Reset'],
];
export default function Simulation({ state, refresh }: PageProps) {
  const [message, setMessage] = useState('Pick an event to see the agents react.');
  const [busy, setBusy] = useState(false);
  const fire = async (id: string, label: string) => {
    setBusy(true);
    try {
      await api(`simulate/${id}`, undefined, 'POST');
      await refresh();
      setMessage(`${label} applied.`);
    } catch (e) {
      setMessage(String(e));
    }
    setBusy(false);
  };
  return (
    <section className="glass space-y-3">
      <div className="flex flex-wrap gap-2">
        {events.map(([id, label]) => (
          <button key={id} className="btn" disabled={busy} onClick={() => void fire(id, label)}>
            {label}
          </button>
        ))}
      </div>
      <p role="status">{message}</p>
      <ul className="text-sm">
        {state.log
          .slice(-8)
          .reverse()
          .map((l) => (
            <li key={l.seq}>
              {l.agent}: {l.message}
            </li>
          ))}
      </ul>
    </section>
  );
}
