/**
 * Galería de un evento o anuncio (equivale a MediaGallery.astro): portada y miniaturas.
 * Todo se abre en el visor a pantalla completa; los videos (MP4 y YouTube embebido) se cargan solo al tocar.
 */
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { coverOf, isVideo, mediaOf, stillOf } from '../lib/media';
import { colors } from '../lib/theme';
import type { MediaItem } from '../lib/types';
import { Icon } from './Icon';
import { MediaViewer } from './MediaViewer';
import { CoverVideo } from './MinistryCard';
import { PlayButton } from './SermonCard';
import { SmartImage } from './SmartImage';

type WithMedia = { media?: MediaItem[]; image?: string | null; cover?: string | null };

export function MediaGallery({ item, title }: { item: WithMedia; title: string }) {
  const [viewer, setViewer] = useState<number | null>(null);
  const media = mediaOf(item);
  const cover = coverOf(item, media);
  if (!cover) return <SmartImage alt={title} label={title} />;
  const open = () => setViewer(media.indexOf(cover));
  return (
    <View>
      {cover.type === 'image' ? (
        <Pressable onPress={open} accessibilityRole="imagebutton" accessibilityLabel={`Ampliar imagen: ${title}`}>
          <SmartImage src={cover.url} alt={title} label={title} />
        </Pressable>
      ) : (
        <View>
          {cover.type === 'video'
            ? (viewer === null ? <CoverVideo url={cover.url} name={title} ratio={16 / 9} /> : <View style={styles.blank} />)
            : <SmartImage src={stillOf(cover)} alt={title} label={title} />}
          <PlayButton label={`Reproducir video: ${title}`} onPress={open} />
        </View>
      )}
      {media.length > 1 ? <MediaThumbs media={media} title={title} onOpen={setViewer} style={styles.strip} /> : null}
      <MediaViewer items={media} index={viewer} title={title} onClose={() => setViewer(null)} />
    </View>
  );
}

/** Solo miniaturas con su visor (calendario). */
export function MediaStrip({ item, title }: { item: WithMedia; title: string }) {
  const [viewer, setViewer] = useState<number | null>(null);
  const media = mediaOf(item);
  if (!media.length) return null;
  return (
    <>
      <MediaThumbs media={media} title={title} onOpen={setViewer} style={{ paddingVertical: 6 }} />
      <MediaViewer items={media} index={viewer} title={title} onClose={() => setViewer(null)} />
    </>
  );
}

function MediaThumbs({ media, title, onOpen, style }: { media: MediaItem[]; title: string; onOpen: (i: number) => void; style?: object }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[{ gap: 8 }, style]}>
      {media.map((x, i) => {
        const still = stillOf(x);
        return (
          <Pressable
            key={`${i}-${x.url}`}
            onPress={() => onOpen(i)}
            accessibilityRole="button"
            accessibilityLabel={`Abrir ${isVideo(x) ? 'video' : 'foto'} ${i + 1} de ${media.length}: ${title}`}
            style={styles.thumb}
          >
            {still ? <Image source={{ uri: still }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="disk" /> : null}
            {isVideo(x) ? <View style={styles.play}><Icon name="play" size={18} color={colors.white} /></View> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  blank: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.surface3 },
  strip: { paddingHorizontal: 12, paddingTop: 10 },
  thumb: { width: 88, height: 66, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' },
  play: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingLeft: 2 },
});
