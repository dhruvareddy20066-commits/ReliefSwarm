import { useState } from 'react';
import type { LogEntry } from '../../../src/types';
import { api, type PageProps } from '../api';

const agents = [
  'Weather Sentinel',
  'Order Coordinator',
  'Inventory Agent',
  'Fleet Tracker',
  'Route Planner',
  'Delivery Agent',
];

function Card({ name, entry }: { name: string; entry?: LogEntry }) {
  const [answer, setAnswer] = useState({ seq: 0, text: '' });
  const explain = async (seq: number) => {
    setAnswer({ seq, text: 'Explaining…' });
    try {
      const r = await api<{ text: string; source: string }>(`explain/${seq}`);
      setAnswer({ seq, text: `${r.text} (${r.source})` });
    } catch (e) {
      setAnswer({ seq, text: String(e) });
    }
  };
  return (
    <article className="glass space-y-2">
      <h2 className="font-semibold text-violet-300">{name}</h2>
      <p className="text-sm">{entry?.message ?? 'No decision yet.'}</p>
      {entry && (
        <button
          className="btn"
          aria-label={`Explain ${name} decision`}
          onClick={() => void explain(entry.seq)}
        >
          Explain
        </button>
      )}
      <p className="text-sm text-cyan-200" aria-live="polite">
        {answer.text && answer.seq !== entry?.seq
          ? `Earlier decision: ${answer.text}`
          : answer.text}
      </p>
    </article>
  );
}
export default function Agents({ state }: PageProps) {
  const card = (name: string) => (
    <Card key={name} name={name} entry={[...state.log].reverse().find((l) => l.agent === name)} />
  );
  return (
    <>
      {card('Commander')}
      <p className="text-center text-cyan-300">
        ↕ The Commander calls each agent and resolves conflicts ↕
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{agents.map(card)}</div>
    </>
  );
}
