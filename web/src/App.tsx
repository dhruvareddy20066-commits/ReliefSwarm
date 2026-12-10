import { motion } from 'framer-motion';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useSwarm } from './api';

const pages = {
  command: ['Command Center', lazy(() => import('./pages/Command'))],
  orders: ['Relief Orders', lazy(() => import('./pages/Orders'))],
  inventory: ['Inventory', lazy(() => import('./pages/Inventory'))],
  fleet: ['Fleet', lazy(() => import('./pages/Fleet'))],
  agents: ['Agents', lazy(() => import('./pages/Agents'))],
  simulation: ['Simulation', lazy(() => import('./pages/Simulation'))],
} as const;
const current = (): keyof typeof pages => {
  const name = location.hash.slice(1);
  return name in pages ? (name as keyof typeof pages) : 'command';
};
const skeleton = (
  <div className="glass h-64 animate-pulse" role="status">
    Loading…
  </div>
);

export function App() {
  const [name, setName] = useState(current);
  const { state, error, refresh } = useSwarm();
  useEffect(() => {
    const onHash = () => setName(current());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  const [title, Page] = pages[name];
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-3 p-3 md:flex-row">
      <nav
        aria-label="Main"
        className="glass flex flex-wrap gap-1 md:w-52 md:flex-col md:self-start"
      >
        <strong className="w-full text-xl text-cyan-300">ReliefSwarm</strong>
        {Object.entries(pages).map(([key, [label]]) => (
          <a
            key={key}
            href={`#${key}`}
            aria-current={key === name ? 'page' : undefined}
            className={`rounded-lg px-3 py-2 ${key === name ? 'bg-violet-500/40' : 'hover:bg-white/10'}`}
          >
            {label}
          </a>
        ))}
      </nav>
      <main className="min-w-0 flex-1 space-y-3">
        <header className="glass flex flex-wrap justify-between gap-2">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-sm">
            Simulated operations data. Weather: {state?.weather ?? 'loading'}
          </p>
        </header>
        {error && (
          <p role="alert" className="glass text-amber-300">
            {error}
          </p>
        )}
        <Suspense fallback={skeleton}>
          {state ? (
            <motion.div
              key={name}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-3"
            >
              <Page state={state} refresh={refresh} />
            </motion.div>
          ) : (
            skeleton
          )}
        </Suspense>
      </main>
    </div>
  );
}
