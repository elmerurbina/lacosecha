/**
 * ¿Puede sonar el contenido multimedia? Solo si la pantalla está visible y la app en primer plano.
 * Los reproductores se pausan al cambiar de pestaña o salir de la app: la app no reproduce en
 * segundo plano (y las condiciones del reproductor de YouTube no lo permiten).
 */
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

const subscribe = (cb: () => void) => {
  const sub = AppState.addEventListener('change', cb);
  return () => sub.remove();
};
const snapshot = () => AppState.currentState !== 'background' && AppState.currentState !== 'inactive';

export function useMediaActive(screenFocused = true): boolean {
  const appActive = useSyncExternalStore(subscribe, snapshot, () => true);
  return screenFocused && appActive;
}
