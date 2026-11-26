/** Célula (equivale a CellCard.astro): foto, título, anfitrión, horario, descripción, mapa y «Cómo llegar». */
import { StyleSheet, Text, View } from 'react-native';
import { openLink } from '../lib/links';
import { colors, fonts, radius } from '../lib/theme';
import type { CellGroup } from '../lib/types';
import { coordsLink, directionsLink, hasCoords, mapEmbed } from '../lib/utils';
import { Icon } from './Icon';
import { MapEmbed } from './MapEmbed';
import { SmartImage } from './SmartImage';
import { Body, Button, Card } from './ui';

export function CellCard({ cell: c }: { cell: CellGroup }) {
  const title = c.title || `Célula ${c.host}`;
  const loc = hasCoords(c) ? { lat: Number(c.lat), lng: Number(c.lng) } : null;
  return (
    <Card>
      <View>
        <SmartImage src={c.image} alt={title} label={title} ratio={4 / 3} />
        {c.meeting ? (
          <View style={styles.meeting}>
            <Icon name="time" size={14} color={colors.onGold} />
            <Text style={styles.meetingText}>{c.meeting}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
        <Body muted>Anfitrión: <Text style={{ color: colors.white, fontFamily: fonts.bold }}>{c.host}</Text></Body>
        <Body>{c.description || 'Un espacio en casa para orar, estudiar la Palabra y compartir como familia. ¡Eres bienvenido!'}</Body>
        {loc ? (
          <>
            <MapEmbed url={mapEmbed(loc.lat, loc.lng)} title={`Mapa: ubicación de ${title}`} height={180} />
            <View style={styles.actions}>
              <Button small variant="ghost" icon="location" label="Ver ubicación" onPress={() => openLink(coordsLink(loc.lat, loc.lng), 'maps', '/app/celulas')} />
              <Button small icon="navigate" label="Cómo llegar" onPress={() => openLink(directionsLink(loc.lat, loc.lng), 'maps', '/app/celulas')} />
            </View>
          </>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  title: { fontFamily: fonts.display, color: colors.white, fontSize: 21 },
  meeting: {
    position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.gold, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill,
  },
  meetingText: { fontFamily: fonts.bold, color: colors.onGold, fontSize: 13 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
