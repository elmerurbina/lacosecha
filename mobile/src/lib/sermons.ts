import type { Sermon } from './types';
import { MONTH_NAMES } from './utils';

/** Prédicas de la más reciente a la más antigua, agrupadas por «Mes Año». */
export function groupSermons(sermons: Sermon[]) {
  const sorted = [...sermons].sort((a, b) => b.date.localeCompare(a.date));
  const groups = new Map<string, Sermon[]>();
  for (const s of sorted) {
    const [y, m] = s.date.split('-');
    const key = `${MONTH_NAMES[Number(m) - 1]} ${y}`;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  return { sorted, groups: [...groups.entries()] };
}
