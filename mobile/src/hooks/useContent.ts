/**
 * Contenido con caché sin conexión («stale-while-revalidate»):
 * 1. Muestra al instante lo que haya en memoria, en el dispositivo o, si no, los datos de respaldo.
 * 2. Consulta Supabase en segundo plano y actualiza la pantalla y la copia guardada.
 * Si la red falla, se conserva lo último que se pudo mostrar y `offline` pasa a true.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { fallbacks, loaders, type ContentKey, type ContentMap } from '../lib/content';
import { getJSON, setJSON } from '../lib/storage';

const CACHE_PREFIX = 'lc-cache:v1:';
/** Tiempo durante el cual una consulta reciente no se repite al cambiar de pantalla. */
const FRESH_MS = 60_000;

type Entry<K extends ContentKey> = { value: ContentMap[K]; at: number; fromNetwork: boolean };
const memory = new Map<ContentKey, Entry<ContentKey>>();
const inFlight = new Map<ContentKey, Promise<Entry<ContentKey>>>();
const listeners = new Map<ContentKey, Set<() => void>>();

const notify = (key: ContentKey) => listeners.get(key)?.forEach((fn) => fn());

async function hydrate<K extends ContentKey>(key: K): Promise<void> {
  if (memory.has(key)) return;
  const stored = await getJSON<{ value: ContentMap[K]; at: number }>(CACHE_PREFIX + key);
  if (stored && !memory.has(key)) {
    memory.set(key, { value: stored.value, at: stored.at, fromNetwork: false });
    notify(key);
  }
}

function fetchFresh<K extends ContentKey>(key: K): Promise<Entry<K>> {
  const pending = inFlight.get(key);
  if (pending) return pending as Promise<Entry<K>>;
  const p = (loaders[key] as () => Promise<ContentMap[K]>)()
    .then((value) => {
      const entry: Entry<K> = { value, at: Date.now(), fromNetwork: true };
      memory.set(key, entry as Entry<ContentKey>);
      void setJSON(CACHE_PREFIX + key, { value, at: entry.at });
      notify(key);
      return entry;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, p as Promise<Entry<ContentKey>>);
  return p;
}

export function useContent<K extends ContentKey>(key: K) {
  const read = () => (memory.get(key) as Entry<K> | undefined)?.value ?? fallbacks[key];
  const [data, setData] = useState<ContentMap[K]>(read);
  const [loading, setLoading] = useState(!memory.get(key)?.fromNetwork);
  const [refreshing, setRefreshing] = useState(false);
  const [offline, setOffline] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const onChange = () => mounted.current && setData(read());
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key)!.add(onChange);

    const cached = memory.get(key);
    const fresh = cached?.fromNetwork && Date.now() - cached.at < FRESH_MS;
    if (!fresh) {
      hydrate(key)
        .then(() => fetchFresh(key))
        .then(() => mounted.current && setOffline(false))
        .catch(() => mounted.current && setOffline(true))
        .finally(() => mounted.current && setLoading(false));
    }
    return () => {
      mounted.current = false;
      listeners.get(key)?.delete(onChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchFresh(key);
      setOffline(false);
    } catch {
      setOffline(true);
    } finally {
      if (mounted.current) setRefreshing(false);
    }
  }, [key]);

  return { data, loading, refreshing, offline, refresh };
}

/** Refresca varias claves a la vez (para «deslizar para actualizar» en pantallas que combinan datos). */
export async function refreshAll(keys: ContentKey[]): Promise<boolean> {
  const results = await Promise.allSettled(keys.map((k) => fetchFresh(k)));
  return results.every((r) => r.status === 'fulfilled');
}

/** Solo para pruebas. */
export function __resetContentCache() {
  memory.clear();
  inFlight.clear();
}
