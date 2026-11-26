/**
 * Horario semanal (equivale a WeekCalendar.astro en su vista de agenda móvil):
 * reuniones agrupadas por día de la semana actual, la nota de oración y una ficha
 * por reunión con «Agregar a Google Calendar».
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PALETTE, currentWeek, gcalLink, scheduleLabel, sortSchedules } from '../lib/calendar';
import { openLink } from '../lib/links';
import { colors, fonts, radius } from '../lib/theme';
import type { Schedule } from '../lib/types';
import { DAY_NAMES, DAY_SHORT, MONTH_NAMES, formatTime } from '../lib/utils';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { Body, Button, Chip, Empty, Title } from './ui';

type Props = { items: Schedule[]; note?: string; address: string };

export function WeekSchedule({ items, note, address }: Props) {
  const week = useMemo(() => currentWeek(), []);
  const events = useMemo(() => sortSchedules(items).map((s, i) => ({ ...s, color: PALETTE[i % PALETTE.length] })), [items]);
  const [open, setOpen] = useState<(typeof events)[number] | null>(null);
  const today = week.days[week.todayDow];
  const first = week.days[0];
  const last = week.days[6];
  const range = first.month === last.month
    ? `${first.date} – ${last.date} de ${MONTH_NAMES[last.month].toLowerCase()}`
    : `${first.date} de ${MONTH_NAMES[first.month].toLowerCase()} – ${last.date} de ${MONTH_NAMES[last.month].toLowerCase()}`;

  return (
    <View style={styles.root}>
      <View style={styles.bar}>
        <View style={styles.logo}>
          <View style={styles.logoTop} />
          <Text style={styles.logoDay}>{today.date}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.month}>{MONTH_NAMES[today.month]} {today.year}</Text>
          <Text style={styles.range}>Semana del {range}</Text>
        </View>
      </View>
      <View style={styles.chips}>
        <Chip label={`Hoy · ${DAY_NAMES[week.todayDow]}`} icon="ellipse" />
        <Chip label="Hora de Nicaragua" icon="time-outline" />
      </View>

      {events.length === 0 ? (
        <Empty title="Pronto publicaremos nuestros horarios." text="Escríbenos por WhatsApp para más información." />
      ) : (
        week.days.map((d) => {
          const list = events.filter((e) => e.day === d.dow);
          if (!list.length) return null;
          const isToday = d.dow === week.todayDow;
          return (
            <View key={d.dow} style={styles.day}>
              <View style={[styles.date, isToday && styles.dateToday]}>
                <Text style={[styles.dow, isToday && { color: colors.onGold }]}>{DAY_SHORT[d.dow]}</Text>
                <Text style={[styles.num, isToday && { color: colors.onGold }]}>{d.date}</Text>
              </View>
              <View style={{ flex: 1, gap: 8 }}>
                {list.map((e) => (
                  <Pressable
                    key={e.id}
                    onPress={() => setOpen(e)}
                    accessibilityRole="button"
                    accessibilityLabel={scheduleLabel(e, formatTime(e.time))}
                    accessibilityHint="Abre los detalles de la reunión"
                    android_ripple={{ color: colors.goldSoft }}
                    style={[styles.ev, { borderLeftColor: e.color }]}
                  >
                    <Text style={styles.evTitle}>{e.title}</Text>
                    <Text style={styles.evTime}>{formatTime(e.time)}{e.description ? ` · ${e.description}` : ''}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          );
        })
      )}

      {note ? (
        <View style={styles.note}>
          <Icon name="hand-left" size={20} />
          <Body style={{ flex: 1 }}>{note}</Body>
        </View>
      ) : null}

      <Sheet visible={!!open} onClose={() => setOpen(null)} accent={open?.color}>
        {open ? (
          <>
            <Title size={24}>{open.title}</Title>
            <Row icon="calendar-outline" text={`Cada ${DAY_NAMES[open.day].toLowerCase()} · ${formatTime(open.time)}`} />
            {open.description ? <Body muted>{open.description}</Body> : null}
            <Row icon="location" text={address} />
            <Button
              label="Agregar a Google Calendar"
              icon="calendar"
              onPress={() => openLink(gcalLink(open, address), 'gcal', '/app/horarios')}
              accessibilityHint="Abre Google Calendar con la reunión semanal"
            />
          </>
        ) : null}
      </Sheet>
    </View>
  );
}

function Row({ icon, text }: { icon: 'calendar-outline' | 'location'; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
      <Icon name={icon} size={18} />
      <Body style={{ flex: 1 }}>{text}</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 12 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 44, height: 46, borderRadius: 10, backgroundColor: colors.white, overflow: 'hidden', alignItems: 'center' },
  logoTop: { height: 12, alignSelf: 'stretch', backgroundColor: colors.gold },
  logoDay: { fontFamily: fonts.bold, fontSize: 20, color: colors.onGold, marginTop: 2 },
  month: { fontFamily: fonts.display, color: colors.white, fontSize: 20 },
  range: { fontFamily: fonts.body, color: colors.muted, fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  day: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  date: { width: 52, borderRadius: 12, paddingVertical: 8, alignItems: 'center', backgroundColor: colors.surface3 },
  dateToday: { backgroundColor: colors.gold },
  dow: { fontFamily: fonts.bold, fontSize: 11, color: colors.muted, textTransform: 'uppercase' },
  num: { fontFamily: fonts.bold, fontSize: 20, color: colors.white },
  ev: {
    backgroundColor: colors.surface2, borderRadius: 10, borderLeftWidth: 4, paddingVertical: 10, paddingHorizontal: 12,
    minHeight: 48, justifyContent: 'center', overflow: 'hidden',
  },
  evTitle: { fontFamily: fonts.bold, color: colors.white, fontSize: 15 },
  evTime: { fontFamily: fonts.body, color: colors.muted, fontSize: 13, marginTop: 2 },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: colors.goldSoft, borderWidth: 1, borderColor: colors.lineGold },
});
