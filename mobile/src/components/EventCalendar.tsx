/**
 * Calendario interactivo (equivale a Calendar.astro, RF-08): vistas mes, semana y día,
 * navegación entre periodos, «Hoy», interruptor de cultos semanales y mensaje sin eventos.
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { gcalEventLink, itemsOn, monthGrid, weekDays, type CalendarItem } from '../lib/calendar';
import { openLink } from '../lib/links';
import { HIT, colors, fonts, radius } from '../lib/theme';
import type { ChurchEvent, Schedule } from '../lib/types';
import { DAY_NAMES, DAY_SHORT, MONTH_NAMES, addDays, formatTime, isoDate, nowInManagua, parseDate } from '../lib/utils';
import { Icon } from './Icon';
import { MediaStrip } from './MediaGallery';
import { Body, Button } from './ui';

type View_ = 'month' | 'week' | 'day';
const MONTHS = MONTH_NAMES.map((m) => m.toLowerCase());

export function EventCalendar({ events, schedules, initialDate }: { events: ChurchEvent[]; schedules: Schedule[]; initialDate?: string }) {
  const todayIso = initialDate ?? nowInManagua().iso;
  const [view, setView] = useState<View_>('month');
  const [cursor, setCursor] = useState(() => parseDate(todayIso));
  const [recurring, setRecurring] = useState(true);

  const on = (d: Date) => itemsOn(d, events, schedules, recurring);

  const title = useMemo(() => {
    if (view === 'month') return `${MONTH_NAMES[cursor.getMonth()]} ${cursor.getFullYear()}`;
    if (view === 'day') return `${DAY_NAMES[cursor.getDay()]}, ${cursor.getDate()} de ${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`;
    const days = weekDays(cursor);
    const a = days[0], b = days[6];
    return a.getMonth() === b.getMonth()
      ? `${a.getDate()} – ${b.getDate()} de ${MONTHS[b.getMonth()]} ${b.getFullYear()}`
      : `${a.getDate()} ${MONTHS[a.getMonth()].slice(0, 3)} – ${b.getDate()} ${MONTHS[b.getMonth()].slice(0, 3)} ${b.getFullYear()}`;
  }, [view, cursor]);

  const shift = (dir: number) => {
    if (view === 'month') setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1));
    else setCursor(addDays(cursor, dir * (view === 'week' ? 7 : 1)));
  };
  const goto = (d: Date) => { setCursor(d); setView('day'); };

  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <IconBtn icon="chevron-back" label="Periodo anterior" onPress={() => shift(-1)} />
        <Pressable onPress={() => setCursor(parseDate(todayIso))} style={styles.today} accessibilityRole="button" accessibilityLabel="Ir a hoy">
          <Text style={styles.todayText}>Hoy</Text>
        </Pressable>
        <IconBtn icon="chevron-forward" label="Periodo siguiente" onPress={() => shift(1)} />
        <Text style={styles.title} accessibilityLiveRegion="polite" numberOfLines={2}>{title}</Text>
      </View>

      <View style={styles.views} accessibilityRole="tablist">
        {(['month', 'week', 'day'] as const).map((v) => (
          <Pressable
            key={v}
            onPress={() => setView(v)}
            accessibilityRole="tab"
            accessibilityState={{ selected: view === v }}
            style={[styles.viewBtn, view === v && styles.viewBtnOn]}
          >
            <Text style={[styles.viewText, view === v && { color: colors.onGold }]}>{v === 'month' ? 'Mes' : v === 'week' ? 'Semana' : 'Día'}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel} nativeID="lbl-recurring">Mostrar cultos y reuniones semanales</Text>
        <Switch
          value={recurring}
          onValueChange={setRecurring}
          accessibilityLabelledBy="lbl-recurring"
          accessibilityLabel="Mostrar cultos y reuniones semanales"
          trackColor={{ true: colors.goldDark, false: colors.surface3 }}
          thumbColor={recurring ? colors.gold : colors.muted}
        />
      </View>

      {view === 'month' ? (
        <MonthView cursor={cursor} today={todayIso} on={on} onPick={goto} recurring={recurring} />
      ) : view === 'week' ? (
        <WeekView cursor={cursor} today={todayIso} on={on} onPick={goto} />
      ) : (
        <DayList items={on(cursor)} />
      )}
    </View>
  );
}

function IconBtn({ icon, label, onPress }: { icon: 'chevron-back' | 'chevron-forward'; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={20} color={colors.white} />
    </Pressable>
  );
}

const EMPTY = 'Aún no se han agregado eventos para este período.';

function MonthView({ cursor, today, on, onPick, recurring }: { cursor: Date; today: string; on: (d: Date) => CalendarItem[]; onPick: (d: Date) => void; recurring: boolean }) {
  const days = monthGrid(cursor);
  const cells = days.map((d) => ({ d, list: on(d) }));
  const any = cells.some(({ list }) => list.some((e) => !e.recurring));
  return (
    <View>
      <View style={styles.monthHead}>
        {DAY_SHORT.map((d) => <Text key={d} style={styles.monthHeadText} importantForAccessibility="no">{d}</Text>)}
      </View>
      <View style={styles.grid}>
        {cells.map(({ d, list }) => {
          const out = d.getMonth() !== cursor.getMonth();
          const isToday = isoDate(d) === today;
          return (
            <Pressable
              key={isoDate(d)}
              onPress={() => onPick(d)}
              style={[styles.cell, isToday && styles.cellToday]}
              accessibilityRole="button"
              accessibilityLabel={`${d.getDate()} de ${MONTHS[d.getMonth()]}: ${list.length ? `${list.length} actividad(es)` : 'sin actividades'}`}
            >
              <Text style={[styles.cellNum, out && { opacity: 0.35 }, isToday && { color: colors.gold }]}>{d.getDate()}</Text>
              <View style={styles.dots}>
                {list.slice(0, 4).map((e) => <View key={e.id} style={[styles.dot, e.recurring ? styles.dotRec : null]} />)}
              </View>
            </Pressable>
          );
        })}
      </View>
      {!any ? <Text style={styles.empty}>{EMPTY}{recurring ? ' Se muestran los cultos semanales regulares.' : ''}</Text> : null}
    </View>
  );
}

function WeekView({ cursor, today, on, onPick }: { cursor: Date; today: string; on: (d: Date) => CalendarItem[]; onPick: (d: Date) => void }) {
  const days = weekDays(cursor);
  const total = days.reduce((n, d) => n + on(d).length, 0);
  return (
    <View style={{ gap: 10 }}>
      {days.map((d) => {
        const list = on(d);
        const isToday = isoDate(d) === today;
        return (
          <View key={isoDate(d)} style={[styles.weekDay, isToday && { borderColor: colors.lineGold }]}>
            <Pressable onPress={() => onPick(d)} style={styles.weekHead} accessibilityRole="button" accessibilityLabel={`Ver ${DAY_NAMES[d.getDay()]} ${d.getDate()}`}>
              <Text style={styles.weekDow}>{DAY_SHORT[d.getDay()]}</Text>
              <Text style={[styles.weekNum, isToday && { color: colors.gold }]}>{d.getDate()}</Text>
            </Pressable>
            <View style={{ flex: 1 }}>
              {list.length ? list.map((e) => <EventItem key={e.id} e={e} />) : <Text style={styles.none}>—</Text>}
            </View>
          </View>
        );
      })}
      {!total ? <Text style={styles.empty}>{EMPTY}</Text> : null}
    </View>
  );
}

function DayList({ items }: { items: CalendarItem[] }) {
  if (!items.length) return <Text style={styles.empty}>{EMPTY}</Text>;
  return <View style={{ gap: 8 }}>{items.map((e) => <EventItem key={e.id} e={e} withCalendar />)}</View>;
}

function EventItem({ e, withCalendar }: { e: CalendarItem; withCalendar?: boolean }) {
  return (
    <View style={[styles.ev, e.recurring && styles.evRec]} accessible={!withCalendar}>
      <Text style={styles.evTime}>{e.time ? formatTime(e.time) : 'Todo el día'}</Text>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.evTitle}>{e.title}</Text>
        {e.description ? <Body muted style={{ fontSize: 13.5, lineHeight: 19 }}>{e.description}</Body> : null}
        {e.location ? <Body muted style={{ fontSize: 13.5 }}>📍 {e.location}</Body> : null}
        {e.recurring ? <Text style={styles.tag}>Semanal</Text> : null}
        {withCalendar && !e.recurring ? <MediaStrip item={e} title={e.title} /> : null}
        {withCalendar && !e.recurring ? (
          <Button
            small
            variant="ghost"
            icon="calendar"
            label="Agregar a Google Calendar"
            style={{ alignSelf: 'flex-start', marginTop: 6 }}
            onPress={() => openLink(gcalEventLink({ id: e.id, title: e.title, date: e.date, time: e.time, description: e.description, location: e.location }), 'gcal', '/app/eventos')}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 14, gap: 12 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  iconBtn: { width: HIT, height: HIT, borderRadius: HIT / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  today: { minHeight: HIT, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineGold, justifyContent: 'center' },
  todayText: { fontFamily: fonts.bold, color: colors.white },
  title: { fontFamily: fonts.display, color: colors.white, fontSize: 19, flexBasis: '100%', marginTop: 4 },
  views: { flexDirection: 'row', backgroundColor: colors.surface3, borderRadius: radius.pill, padding: 4 },
  viewBtn: { flex: 1, minHeight: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  viewBtnOn: { backgroundColor: colors.gold },
  viewText: { fontFamily: fonts.bold, color: colors.text },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: HIT },
  switchLabel: { flex: 1, fontFamily: fonts.medium, color: colors.text },
  monthHead: { flexDirection: 'row' },
  monthHeadText: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 12, color: colors.muted, paddingVertical: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, minHeight: 50, alignItems: 'center', paddingVertical: 6, borderRadius: 10 },
  cellToday: { backgroundColor: colors.goldSoft },
  cellNum: { fontFamily: fonts.bold, color: colors.white, fontSize: 15 },
  dots: { flexDirection: 'row', gap: 3, marginTop: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.gold },
  dotRec: { backgroundColor: colors.muted },
  empty: { fontFamily: fonts.body, color: colors.muted, textAlign: 'center', padding: 12 },
  weekDay: { flexDirection: 'row', gap: 10, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface2 },
  weekHead: { width: 48, minHeight: HIT, alignItems: 'center', justifyContent: 'center' },
  weekDow: { fontFamily: fonts.bold, fontSize: 11, color: colors.muted, textTransform: 'uppercase' },
  weekNum: { fontFamily: fonts.bold, fontSize: 20, color: colors.white },
  none: { color: colors.muted, paddingVertical: 12 },
  ev: { flexDirection: 'row', gap: 10, padding: 10, borderRadius: 10, backgroundColor: colors.surface2, borderLeftWidth: 3, borderLeftColor: colors.gold, marginBottom: 6 },
  evRec: { borderLeftColor: colors.muted },
  evTime: { fontFamily: fonts.bold, color: colors.gold, fontSize: 13, width: 72 },
  evTitle: { fontFamily: fonts.bold, color: colors.white, fontSize: 15 },
  tag: { fontFamily: fonts.bold, fontSize: 11, color: colors.muted, textTransform: 'uppercase', letterSpacing: 1, marginTop: 2 },
});
