/**
 * Ministerio (equivale a MinistryCard.astro): portada (foto o video), resumen y panel
 * desplegable con descripción, actividades, galería y líderes.
 */
import { useVideoPlayer, VideoView } from 'expo-video';
import { Image } from 'expo-image';
import { useState } from 'react';
import { LayoutAnimation, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { HIT, colors, fonts, radius } from '../lib/theme';
import type { MediaItem, Ministry } from '../lib/types';
import { Icon, ministryIcon } from './Icon';
import { MediaViewer } from './MediaViewer';
import { SmartImage } from './SmartImage';
import { Body, Card } from './ui';

export function ministryMedia(m: Ministry): MediaItem[] {
  return m.media?.length ? m.media : m.image ? [{ url: m.image, type: 'image' }] : [];
}

export function MinistryCard({ ministry: m, defaultOpen = false }: { ministry: Ministry; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [viewer, setViewer] = useState<number | null>(null);
  const media = ministryMedia(m);
  const cover = media.find((x) => x.url === m.cover) ?? media[0] ?? null;
  const photos = media.filter((x) => x.type === 'image').length;
  const videos = media.length - photos;

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen(!open);
  };

  return (
    <Card>
      <View>
        {cover?.type === 'video' ? <CoverVideo url={cover.url} name={m.name} /> : <SmartImage src={cover?.url} alt={m.name} ratio={16 / 10} />}
        {media.length > 1 ? (
          <Pressable
            style={styles.count}
            onPress={() => setViewer(cover ? media.indexOf(cover) : 0)}
            accessibilityRole="button"
            accessibilityLabel={`Ver galería de ${m.name}: ${photos} fotos y ${videos} videos`}
          >
            {photos > 0 ? <Text style={styles.countText}><Icon name="camera" size={14} color={colors.white} /> {photos}</Text> : null}
            {videos > 0 ? <Text style={styles.countText}><Icon name="videocam" size={14} color={colors.white} /> {videos}</Text> : null}
            <Icon name="expand" size={14} color={colors.white} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.body}>
        <View style={styles.icon}><Icon name={ministryIcon(m.icon)} size={22} /></View>
        <Text style={styles.name} accessibilityRole="header">{m.name}</Text>
        <Body muted>{m.summary}</Body>

        {open ? (
          <View style={{ gap: 8, marginTop: 8 }}>
            <Body>{m.description}</Body>
            {m.activities.length > 0 ? (
              <>
                <Text style={styles.h4}>Actividades</Text>
                {m.activities.map((a) => <Body key={a}>• {a}</Body>)}
              </>
            ) : null}
            {media.length > 1 ? (
              <>
                <Text style={styles.h4}>Galería</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {media.map((x, i) => (
                    <Pressable
                      key={`${i}-${x.url}`}
                      onPress={() => setViewer(i)}
                      accessibilityRole="button"
                      accessibilityLabel={`Abrir ${x.type === 'video' ? 'video' : 'foto'} ${i + 1} de ${media.length}`}
                      style={styles.thumb}
                    >
                      {x.type === 'video'
                        ? <View style={[StyleSheet.absoluteFill, styles.thumbVideo]}><Icon name="play" size={22} color={colors.white} /></View>
                        : <Image source={{ uri: x.url }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" />}
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            ) : null}
            {m.leaders.length > 0 ? (
              <>
                <Text style={styles.h4}>{m.leaders.length > 1 ? 'Líderes' : 'Líder'}</Text>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <Icon name="people" size={18} />
                  <Body style={{ flex: 1 }}>{m.leaders.join(', ')}</Body>
                </View>
              </>
            ) : null}
          </View>
        ) : null}

        <Pressable
          onPress={toggle}
          style={styles.toggle}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={open ? `Ver menos de ${m.name}` : `Ver más de ${m.name}`}
        >
          <Text style={styles.toggleText}>{open ? 'Ver menos' : 'Ver más'}</Text>
          <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><Icon name="chevron-down" size={18} /></View>
        </Pressable>
      </View>
      <MediaViewer items={media} index={viewer} title={m.name} onClose={() => setViewer(null)} />
    </Card>
  );
}

/** Video de portada: silenciado y en bucle, como en la web. */
function CoverVideo({ url, name }: { url: string; name: string }) {
  const player = useVideoPlayer(url, (p) => { p.muted = true; p.loop = true; p.play(); });
  return (
    <VideoView
      player={player}
      style={{ width: '100%', aspectRatio: 16 / 10, backgroundColor: colors.surface3 }}
      nativeControls={false}
      contentFit="cover"
      surfaceType="textureView"
      accessibilityLabel={`Video de ${name}`}
    />
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 6 },
  icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center', marginTop: -38, borderWidth: 1, borderColor: colors.lineGold },
  name: { fontFamily: fonts.display, color: colors.white, fontSize: 21, marginTop: 4 },
  h4: { fontFamily: fonts.bold, color: colors.gold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', marginTop: 6 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: HIT, alignSelf: 'flex-start' },
  toggleText: { fontFamily: fonts.bold, color: colors.gold },
  count: {
    position: 'absolute', right: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36,
    paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: 'rgba(0,0,0,0.7)',
  },
  countText: { color: colors.white, fontFamily: fonts.bold, fontSize: 13 },
  thumb: { width: 88, height: 66, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.surface3 },
  thumbVideo: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface3 },
});
