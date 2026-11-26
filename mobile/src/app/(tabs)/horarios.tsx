/** Horarios y ubicación (equivale a src/pages/horarios.astro). */
import { StyleSheet, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { MapEmbed } from '../../components/MapEmbed';
import { Screen } from '../../components/Screen';
import { Body, Button, SectionHeading } from '../../components/ui';
import { WeekSchedule } from '../../components/WeekSchedule';
import { refreshAll, useContent } from '../../hooks/useContent';
import { openLink } from '../../lib/links';
import { links } from '../../lib/utils';

export default function Horarios() {
  const site = useContent('site');
  const schedules = useContent('schedules');
  const { data: note } = useContent('prayerNote');
  const s = site.data;
  const l = links(s);
  const path = '/app/horarios';

  return (
    <Screen offline={schedules.offline} onRefresh={() => refreshAll(['site', 'schedules', 'prayerNote'])}>
      <SectionHeading eyebrow="Horarios" title="Cultos y reuniones semanales" lead="Toca cualquier reunión para ver los detalles y agregarla a tu calendario." />
      <WeekSchedule items={schedules.data} note={note} address={s.address} />
      <View style={styles.note}>
        <Icon name="information-circle" size={18} />
        <Body muted style={{ flex: 1, fontSize: 14 }}>Los horarios pueden variar en fechas especiales. Mantente atento a nuestras redes sociales.</Body>
      </View>

      <View style={{ marginTop: 32, gap: 12 }}>
        <SectionHeading eyebrow="Ubicación" title="Cómo llegar" />
        <View style={styles.address}>
          <Icon name="location" size={22} />
          <View style={{ flex: 1 }}>
            <Body>{s.address}</Body>
            <Body muted>{s.city}</Body>
          </View>
        </View>
        <MapEmbed url={l.mapEmbed} title="Mapa de la ubicación de la Comunidad Evangélica La Cosecha" height={260} />
        <Button label="Cómo llegar" icon="navigate" onPress={() => openLink(l.directions, 'maps', path)} />
        <Button label="Ver en Google Maps" variant="ghost" icon="location" onPress={() => openLink(l.maps, 'maps', path)} />
        <Button label="Pedir indicaciones" variant="ghost" icon="logo-whatsapp" onPress={() => openLink(l.whatsapp, 'whatsapp', path)} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 14 },
  address: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
});
