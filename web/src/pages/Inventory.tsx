import type { PageProps } from '../api';

export default function Inventory({ state }: PageProps) {
  return state.warehouses.map((w) => (
    <section key={w.id} className="glass">
      <h2 className="font-semibold">{w.name}</h2>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.entries(w.stock).map(([item, qty]) => (
          <div key={item}>
            <dt className="capitalize">{item}</dt>
            <dd className={qty < 150 ? 'text-amber-300' : 'text-cyan-300'}>
              {qty} units{qty < 150 ? ' (low stock)' : ''}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  ));
}
