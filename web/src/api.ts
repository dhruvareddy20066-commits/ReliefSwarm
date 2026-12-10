import { useCallback, useEffect, useState } from 'react';
import type { State } from '../../src/types';

export async function api<T>(
  path: string,
  body?: object,
  method = body ? 'POST' : 'GET',
): Promise<T> {
  const res = await fetch(`/api/${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok)
    throw new Error(
      res.status === 429 ? 'Too many requests. Wait a minute.' : `Request failed (${res.status})`,
    );
  return (await res.json()) as T;
}
export function useSwarm() {
  const [state, setState] = useState<State>();
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try {
      setState(await api<State>('state'));
      setError('');
    } catch (e) {
      setError(`Cannot reach the server. Retrying. ${String(e)}`);
    }
  }, []);
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), 3000);
    return () => clearInterval(timer);
  }, [refresh]);
  return { state, error, refresh };
}
export interface PageProps {
  state: State;
  refresh: () => Promise<void>;
}
