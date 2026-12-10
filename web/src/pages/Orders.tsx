import { useState, type FormEvent } from 'react';
import { api, type PageProps } from '../api';
import { priority } from '../../../src/agents/coordinator';

export default function Orders({ state, refresh }: PageProps) {
  const [message, setMessage] = useState('');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const zone = state.zones.find((z) => z.id === f.get('zone')) ?? state.zones[0];
    try {
      await api('orders', {
        place: `${zone.name} shelter`,
        pos: zone.pos,
        item: f.get('item'),
        qty: Number(f.get('qty')),
        severity: Number(f.get('severity')),
        people: Number(f.get('people')),
      });
      setMessage('Request created.');
      await refresh();
    } catch (err) {
      setMessage(String(err));
    }
  };
  const number = (name: string, label: string, value: number, max: number) => (
    <label>
      {label}
      <input
        className="field"
        type="number"
        name={name}
        defaultValue={value}
        min={1}
        max={max}
        required
      />
    </label>
  );
  return (
    <>
      <form onSubmit={(e) => void submit(e)} className="glass grid gap-3 sm:grid-cols-3">
        <label>
          Area
          <select className="field" name="zone">
            {state.zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Item
          <select className="field" name="item">
            {['food', 'water', 'medicine', 'blankets'].map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        {number('qty', 'Quantity', 100, 500)}
        {number('severity', 'Severity (1 to 5)', 3, 5)}
        {number('people', 'People affected', 200, 100000)}
        <button className="btn self-end">Create request</button>
        <p role="status">{message}</p>
      </form>
      {state.orders.map((o) => (
        <article key={o.id} className="glass">
          <h2 className="font-semibold">
            {o.id}: {o.qty} {o.item} to {o.place}
          </h2>
          <p className="text-sm">
            Priority {Math.round(priority(o, Date.now()))}. Vehicle: {o.vehicleId ?? 'none yet'}
          </p>
          <ol className="mt-2 flex gap-2 text-sm" aria-label="Status timeline">
            {['Requested', 'Dispatched', 'Delivered'].map((step, i) => {
              const done = i <= (o.status === 'delivered' ? 2 : o.status === 'assigned' ? 1 : 0);
              return (
                <li
                  key={step}
                  className={`flex-1 border-t-4 pt-1 ${done ? 'border-cyan-300' : 'border-white/20'}`}
                >
                  {step}
                  {done ? ' ✓' : ''}
                </li>
              );
            })}
          </ol>
          {o.status === 'held' && <p className="text-amber-300">Held: {o.reason}</p>}
        </article>
      ))}
    </>
  );
}
