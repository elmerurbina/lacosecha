/** Utilidades del «Salmo del día». */
import type { Psalm } from './types';
import { nowInManagua } from './utils';

/** Salmos visibles hoy (por si la copia sin conexión tiene alguno con fecha futura), del más reciente al más antiguo. */
export function visiblePsalms(list: Psalm[], today: string = nowInManagua().iso): Psalm[] {
  return list.filter((p) => p.date <= today).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

/** Texto para compartir. */
export const psalmShareText = (p: Psalm) => `${p.reference}\n\n${p.text}\n\nReflexión: ${p.reflection}\n\n— Comunidad Evangélica La Cosecha`;
