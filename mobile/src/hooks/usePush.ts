/** Estado compartido de las notificaciones (la tarjeta de Inicio/Salmo y el interruptor de Ajustes se mantienen sincronizados). */
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { disablePush, enablePush, getPushStatus, type EnableResult, type PushStatus } from '../lib/notifications';

const listeners = new Set<(s: PushStatus) => void>();
const broadcast = (s: PushStatus) => listeners.forEach((fn) => fn(s));

export function usePush() {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () => void getPushStatus().then((s) => alive && setStatus(s));
    load();
    listeners.add(setStatus);
    // Al volver de los ajustes de Android el permiso pudo cambiar.
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') load(); });
    return () => { alive = false; listeners.delete(setStatus); sub.remove(); };
  }, []);

  const enable = useCallback(async (): Promise<EnableResult> => {
    setBusy(true);
    try {
      const r = await enablePush();
      broadcast(await getPushStatus());
      return r;
    } finally {
      setBusy(false);
    }
  }, []);

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      await disablePush();
      broadcast('disabled');
    } finally {
      setBusy(false);
    }
  }, []);

  return { status, busy, enable, disable };
}
