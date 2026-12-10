import type { PageProps } from '../api';

export default function Fleet({ state }: PageProps) {
  return state.vehicles.map((v) => {
    const o = state.orders.find((x) => x.id === v.orderId);
    return (
      <article key={v.id} className="glass">
        <h2 className="font-semibold">Vehicle {v.id}</h2>
        <p className={v.status === 'broken' ? 'text-red-400' : 'text-cyan-300'}>
          Status: {v.status}
        </p>
        <p>
          Load: {o ? `${o.qty} ${o.item}` : 'empty'} of {v.capacity} capacity
        </p>
        <p>Mission: {o ? `${o.id} to ${o.place}` : 'none'}</p>
        <label>
          Fuel {v.fuel}% <progress max={100} value={v.fuel} className="w-full" />
        </label>
      </article>
    );
  });
}
