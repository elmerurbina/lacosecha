/** Inicio (equivale a src/pages/index.astro). */
import { Image } from 'expo-image';
import { LinearGradientLike } from '../../components/Gradient';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IoniconName } from '../../components/Icon';
import { AnnouncementList, EventCard, Gallery } from '../../components/Lists';
import { MinistryCard } from '../../components/MinistryCard';
import { PushOptIn } from '../../components/PushOptIn';
import { Screen } from '../../components/Screen';
import { SmartImage } from '../../components/SmartImage';
import { Body, Button, Empty, Eyebrow, SectionHeading, Title } from '../../components/ui';
import { WeekSchedule } from '../../components/WeekSchedule';
import { refreshAll, useContent } from '../../hooks/useContent';
import { upcomingEvents } from '../../lib/calendar';
import { resolveUrl } from '../../lib/config';
import { openLink } from '../../lib/links';
import { visiblePsalms } from '../../lib/psalms';
import { colors, fonts, radius } from '../../lib/theme';
import { links } from '../../lib/utils';

const QUICK: { href: Href; icon: IoniconName; title: string; text: string }[] = [
  { href: '/horarios', icon: 'time', title: 'Horarios', text: 'Días y horas de culto' },
  { href: '/ministerios', icon: 'people', title: 'Ministerios', text: 'Encuentra tu lugar' },
  { href: '/eventos', icon: 'calendar', title: 'Eventos', text: 'Calendario y anuncios' },
  { href: '/predicas', icon: 'play', title: 'Prédicas', text: 'Mensajes de la Palabra' },
  { href: '/oracion', icon: 'heart', title: 'Oración', text: 'Envíanos tu petición' },
  { href: '/horarios', icon: 'location', title: 'Ubicación', text: 'Cómo llegar' },
];

export default function Home() {
  const site = useContent('site');
  const { data: schedules } = useContent('schedules');
  const { data: note } = useContent('prayerNote');
  const { data: events } = useContent('events');
  const { data: ministries } = useContent('ministries');
  const { data: announcements } = useContent('announcements');
  const { data: gallery } = useContent('gallery');
  const { data: psalms } = useContent('psalms');
  const psalm = visiblePsalms(psalms)[0];
  const s = site.data;
  const l = links(s);
  const upcoming = upcomingEvents(events, 3);

  return (
    <Screen
      topInset={false}
      padded={false}
      offline={site.offline}
      onRefresh={() => refreshAll(['site', 'prayerNote', 'schedules', 'events', 'ministries', 'announcements', 'gallery', 'psalms'])}
      testID="home"
    >
      {/* Portada */}
      <View style={styles.hero}>
        {s.heroImage ? <Image source={{ uri: s.heroImage }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" accessibilityIgnoresInvertColors /> : null}
        <LinearGradientLike />
        <View style={styles.heroInner}>
          <Image source={require('../../../assets/splash-icon.png')} style={styles.logo} contentFit="contain" accessibilityLabel={s.name} />
          <Eyebrow>{s.denomination} · Juigalpa</Eyebrow>
          <Title size={34} style={{ textAlign: 'center' }}>{s.name}</Title>
          <Text style={styles.motto}>“{s.motto}”</Text>
          <Text style={styles.mottoRef}>{s.mottoRef}</Text>
          <View style={styles.heroActions}>
            <Button label="Horarios" icon="time" onPress={() => router.push('/horarios')} />
            <Button label="Cómo llegar" variant="ghost" icon="navigate" onPress={() => openLink(l.directions, 'maps', '/app')} />
          </View>
        </View>
      </View>

      <View style={styles.content}>
        {/* Accesos rápidos */}
        <View style={styles.quick} accessibilityLabel="Accesos rápidos">
          {QUICK.map((q) => (
            <Pressable
              key={q.title}
              onPress={() => router.push(q.href)}
              style={({ pressed }) => [styles.quickItem, pressed && { borderColor: colors.gold }]}
              android_ripple={{ color: colors.goldSoft }}
              accessibilityRole="button"
              accessibilityLabel={`${q.title}: ${q.text}`}
            >
              <View style={styles.quickIcon}><Icon name={q.icon} size={20} /></View>
              <Text style={styles.quickTitle}>{q.title}</Text>
              <Text style={styles.quickText}>{q.text}</Text>
            </Pressable>
          ))}
        </View>

        {/* Salmo del día */}
        <View style={{ gap: 12 }}>
        {psalm ? (
          <Pressable
            onPress={() => router.push({ pathname: '/salmo', params: { id: psalm.id } })}
            style={({ pressed }) => [styles.psalm, pressed && { borderColor: colors.gold }]}
            android_ripple={{ color: colors.goldSoft }}
            accessibilityRole="button"
            accessibilityLabel={`Salmo del día: ${psalm.reference}`}
            accessibilityHint="Abre el salmo completo con su reflexión"
            testID="home-psalm"
          >
            <Eyebrow>Salmo del día</Eyebrow>
            <Title size={22}>{psalm.reference}</Title>
            <Text style={styles.psalmText} numberOfLines={3}>{psalm.text}</Text>
            <View style={styles.psalmMore}>
              <Text style={styles.psalmMoreText}>Leer el salmo y la reflexión</Text>
              <Icon name="arrow-forward" size={16} />
            </View>
          </Pressable>
        ) : null}
        <PushOptIn />
        </View>

        {/* Bienvenida */}
        <View style={styles.section}>
          <View style={styles.welcomeImg}>
            <SmartImage src={resolveUrl('/images/galeria/bienvenidos.jpg')} alt="Bienvenidos a la Comunidad Evangélica La Cosecha" label="Bienvenidos" ratio={4 / 3} />
            <View style={styles.badge}><Text style={styles.badgeSmall}>DESDE</Text><Text style={styles.badgeYear}>2025</Text></View>
          </View>
          <Eyebrow>Bienvenido a casa</Eyebrow>
          <Title>Una iglesia para toda la familia</Title>
          <Body>{s.description}</Body>
          <Body muted>
            Pastoreada por el <Text style={styles.gold}>Pastor {s.pastor}</Text> y la <Text style={styles.gold}>Pastora {s.associatePastor}</Text>, bajo la cobertura de las {s.denomination}.
          </Body>
          <Button label="Conócenos" icon="arrow-forward" onPress={() => router.push('/quienes-somos')} style={{ alignSelf: 'flex-start' }} />
        </View>

        {/* Horarios */}
        <View style={styles.section}>
          <SectionHeading eyebrow="Te esperamos" title="Horarios de culto y reuniones" lead="Ven tal como eres. Toca cualquier reunión para ver los detalles y agregarla a tu calendario." />
          <WeekSchedule items={schedules} note={note} address={s.address} />
        </View>

        {/* Próximos eventos */}
        <View style={styles.section}>
          <SectionHeading eyebrow="Agenda" title="Próximos eventos" />
          {upcoming.length ? (
            <View style={{ gap: 12 }}>{upcoming.map((e) => <EventCard key={e.id} e={e} />)}</View>
          ) : (
            <Empty title="Aún no se han agregado eventos próximos." text="Nuestras actividades se anuncian en redes sociales.">
              <View style={styles.row}>
                <Button small variant="ghost" icon="logo-facebook" label="Facebook" onPress={() => openLink(s.social.facebook, 'facebook', '/app')} />
                <Button small variant="ghost" icon="logo-instagram" label="Instagram" onPress={() => openLink(s.social.instagram, 'instagram', '/app')} />
                <Button small variant="ghost" icon="logo-tiktok" label="TikTok" onPress={() => openLink(s.social.tiktok, 'tiktok', '/app')} />
              </View>
            </Empty>
          )}
          <Button variant="ghost" label="Ver calendario completo" onPress={() => router.push('/eventos')} />
        </View>

        {/* Ministerios */}
        <View style={styles.section}>
          <SectionHeading eyebrow="Ministerios" title="Sirviendo con amor" lead="Cada ministerio es una oportunidad para crecer, servir y llevar esperanza." />
          <View style={{ gap: 14 }}>{ministries.slice(0, 3).map((m) => <MinistryCard key={m.id} ministry={m} />)}</View>
          <Button label="Ver todos los ministerios" onPress={() => router.push('/ministerios')} />
        </View>

        {/* Anuncios */}
        <View style={styles.section}>
          <SectionHeading eyebrow="Anuncios" title="Lo que está pasando" />
          <AnnouncementList items={announcements} limit={2} />
        </View>

        {/* Galería */}
        <View style={styles.section}>
          <SectionHeading eyebrow="Galería" title="Momentos de nuestra comunidad" />
          <Gallery items={gallery} initial={6} />
        </View>

        {/* Oración */}
        <View style={styles.cta}>
          <View style={styles.ctaIcon}><Icon name="hand-left" size={40} /></View>
          <Title style={{ textAlign: 'center' }}>¿Podemos orar por ti?</Title>
          <Body muted style={{ textAlign: 'center' }}>Comparte tu petición con nuestro equipo pastoral. Es confidencial.</Body>
          <Button label="Enviar petición de oración" icon="heart" onPress={() => router.push('/oracion')} />
          <Button label="Escríbenos" variant="ghost" icon="logo-whatsapp" onPress={() => openLink(l.whatsapp, 'whatsapp', '/app')} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  psalm: { padding: 18, gap: 6, borderRadius: radius.md, borderWidth: 1, borderColor: colors.lineGold, backgroundColor: colors.surface2 },
  psalmText: { fontFamily: fonts.displayItalic, color: colors.goldLight, fontSize: 16.5, lineHeight: 25 },
  psalmMore: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, minHeight: 32 },
  psalmMoreText: { fontFamily: fonts.bold, color: colors.gold, fontSize: 14 },
  hero: { minHeight: 520, justifyContent: 'flex-end', backgroundColor: colors.black },
  heroInner: { alignItems: 'center', paddingHorizontal: 20, paddingTop: 72, paddingBottom: 36, gap: 8 },
  logo: { width: 150, height: 150 },
  motto: { fontFamily: fonts.displayItalic, color: colors.goldLight, fontSize: 18, textAlign: 'center', marginTop: 6 },
  mottoRef: { fontFamily: fonts.bold, color: colors.muted, fontSize: 12, letterSpacing: 2 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 12 },
  content: { paddingHorizontal: 16, gap: 36, marginTop: 8 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickItem: {
    width: '31%', flexGrow: 1, padding: 12, gap: 6, borderRadius: radius.md, backgroundColor: colors.surface2,
    borderWidth: 1, borderColor: colors.line, overflow: 'hidden', minHeight: 110,
  },
  quickIcon: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
  quickTitle: { fontFamily: fonts.bold, color: colors.white, fontSize: 14 },
  quickText: { fontFamily: fonts.body, color: colors.muted, fontSize: 12, lineHeight: 16 },
  section: { gap: 12 },
  welcomeImg: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line, marginBottom: 8 },
  badge: { position: 'absolute', right: 12, bottom: 12, backgroundColor: colors.gold, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center' },
  badgeSmall: { fontFamily: fonts.bold, color: colors.onGold, fontSize: 10, letterSpacing: 2 },
  badgeYear: { fontFamily: fonts.display, color: colors.onGold, fontSize: 26 },
  gold: { color: colors.gold, fontFamily: fonts.bold },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 6 },
  cta: { alignItems: 'stretch', gap: 12, padding: 22, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineGold },
  ctaIcon: { alignSelf: 'center', width: 84, height: 84, borderRadius: 42, backgroundColor: colors.goldSoft, borderWidth: 1, borderColor: colors.lineGold, alignItems: 'center', justifyContent: 'center' },
});
