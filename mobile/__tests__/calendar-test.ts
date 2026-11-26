import { currentWeek, gcalEventLink, gcalLink, itemsOn, monthGrid, noteSpan, sortSchedules, upcomingEvents, weekDays } from '../src/lib/calendar';
import { groupSermons } from '../src/lib/sermons';
import type { ChurchEvent, Schedule } from '../src/lib/types';

const sunday: Schedule = { id: 'dom', title: 'Culto principal', day: 0, time: '17:30', featured: true };
const thursday: Schedule = { id: 'jue', title: 'Discipulado', day: 4, time: '18:00' };

const params = (url: string) =>
  Object.fromEntries(url.split('?')[1].split('&').map((kv) => kv.split('=').map(decodeURIComponent)));

describe('gcalLink', () => {
  // Miércoles 7 de enero de 2026, 10:00 en Managua (16:00 UTC)
  const now = new Date(Date.UTC(2026, 0, 7, 16, 0));

  it('programa la próxima ocurrencia con repetición semanal', () => {
    const p = params(gcalLink(thursday, 'Juigalpa', now));
    expect(p.dates).toBe('20260108T180000/20260108T193000');
    expect(p.recur).toBe('RRULE:FREQ=WEEKLY');
    expect(p.ctz).toBe('America/Managua');
    expect(p.location).toBe('Juigalpa');
  });

  it('si la reunión de hoy ya pasó, usa la de la próxima semana', () => {
    const wed: Schedule = { id: 'mie', title: 'Culto', day: 3, time: '09:00' };
    expect(params(gcalLink(wed, 'x', now)).dates.startsWith('20260114')).toBe(true);
  });

  it('las reuniones destacadas duran 2 horas', () => {
    expect(params(gcalLink(sunday, 'x', now)).dates).toBe('20260111T173000/20260111T193000');
  });
});

describe('gcalEventLink', () => {
  it('evento con hora', () => {
    const p = params(gcalEventLink({ id: '1', title: 'Vigilia', date: '2026-02-14', time: '19:00' }));
    expect(p.dates).toBe('20260214T190000/20260214T210000');
  });
  it('evento de todo el día', () => {
    const p = params(gcalEventLink({ id: '1', title: 'Retiro', date: '2026-12-31' }));
    expect(p.dates).toBe('20261231/20270101');
  });
});

describe('itemsOn', () => {
  const events: ChurchEvent[] = [{ id: 'e1', title: 'Bautizos', date: '2026-01-11', time: '10:00' }];
  const day = new Date(2026, 0, 11); // domingo

  it('combina eventos y cultos semanales ordenados por hora', () => {
    const list = itemsOn(day, events, [sunday], true);
    expect(list.map((x) => x.title)).toEqual(['Bautizos', 'Culto principal']);
    expect(list[1].recurring).toBe(true);
  });

  it('oculta los cultos semanales con el interruptor apagado', () => {
    expect(itemsOn(day, events, [sunday], false)).toHaveLength(1);
  });
});

describe('cuadrículas', () => {
  it('el mes tiene 42 días y empieza en domingo', () => {
    const grid = monthGrid(new Date(2026, 1, 15));
    expect(grid).toHaveLength(42);
    expect(grid[0].getDay()).toBe(0);
    expect(grid.some((d) => d.getMonth() === 1 && d.getDate() === 1)).toBe(true);
  });
  it('la semana va de domingo a sábado', () => {
    const w = weekDays(new Date(2026, 0, 7));
    expect(w[0].getDate()).toBe(4);
    expect(w[6].getDate()).toBe(10);
  });
  it('currentWeek marca el día de hoy en Managua', () => {
    const w = currentWeek(new Date(Date.UTC(2026, 0, 7, 16, 0)));
    expect(w.todayDow).toBe(3);
    expect(w.days[0].date).toBe(4);
  });
});

describe('otros', () => {
  it('upcomingEvents descarta los pasados y limita', () => {
    const now = new Date(Date.UTC(2026, 0, 7, 16));
    const ev = ['2026-01-01', '2026-03-01', '2026-01-07', '2026-02-01', '2026-04-01'].map((date, i) => ({ id: String(i), title: 't', date }));
    expect(upcomingEvents(ev, 3, now).map((e) => e.date)).toEqual(['2026-01-07', '2026-02-01', '2026-03-01']);
  });
  it('sortSchedules ordena por día y hora', () => {
    expect(sortSchedules([thursday, sunday]).map((s) => s.id)).toEqual(['dom', 'jue']);
  });
  it('noteSpan detecta «lunes a viernes»', () => {
    expect(noteSpan('Oración: de lunes a viernes')).toEqual({ from: 1, to: 5 });
    expect(noteSpan('Todos los días')).toEqual({ from: 0, to: 6 });
  });
  it('groupSermons agrupa por mes, del más reciente al más antiguo', () => {
    const { sorted, groups } = groupSermons([
      { id: 'a', title: 'A', date: '2026-01-04' },
      { id: 'b', title: 'B', date: '2026-02-01' },
      { id: 'c', title: 'C', date: '2026-01-18' },
    ]);
    expect(sorted.map((s) => s.id)).toEqual(['b', 'c', 'a']);
    expect(groups.map(([k, v]) => [k, v.length])).toEqual([['Febrero 2026', 1], ['Enero 2026', 2]]);
  });
});
