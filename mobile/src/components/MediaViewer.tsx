/** Visor a pantalla completa de fotos y videos (equivale a lib/lightbox.ts del sitio). */
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useRef, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HIT, colors, fonts } from '../lib/theme';
import { useMediaActive } from '../hooks/useMediaActive';
import type { MediaItem } from '../lib/types';
import { parseYouTubeUrl } from '../lib/youtube';
import { Icon } from './Icon';
import { YouTubePlayer } from './YouTubePlayer';

export type ViewerItem = MediaItem & { caption?: string };

type Props = { items: ViewerItem[]; index: number | null; title: string; onClose: () => void };

export function MediaViewer({ items, index, title, onClose }: Props) {
  return (
    <Modal visible={index !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      {index !== null ? <ViewerBody key={index} items={items} initial={index} title={title} onClose={onClose} /> : null}
    </Modal>
  );
}

function ViewerBody({ items, initial, title, onClose }: { items: ViewerItem[]; initial: number; title: string; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(initial);
  const list = useRef<FlatList<ViewerItem>>(null);

  const go = (i: number) => {
    const next = Math.max(0, Math.min(items.length - 1, i));
    setCurrent(next);
    list.current?.scrollToIndex({ index: next, animated: true });
  };
  const item = items[current];

  return (
    <View style={styles.root} accessibilityViewIsModal>
        <FlatList
          ref={list}
          data={items}
          horizontal
          pagingEnabled
          initialScrollIndex={initial}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          keyExtractor={(x, i) => `${i}-${x.url}`}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item: x, index: i }) => (
            <View style={{ width, height, justifyContent: 'center' }}>
              {x.type !== 'image'
                ? (i !== current ? <View style={{ flex: 1 }} />
                  : x.type === 'youtube' ? <ViewerYouTube url={x.url} title={title} /> : <ViewerVideo url={x.url} />)
                : <Image source={{ uri: x.url }} style={{ width, height: height * 0.8 }} contentFit="contain" cachePolicy="disk" accessibilityLabel={x.caption ?? `${title}: foto ${i + 1}`} />}
            </View>
          )}
        />
        <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
          <Text style={styles.counter} accessibilityLiveRegion="polite">
            {title} · {current + 1} / {items.length}
          </Text>
          <Pressable onPress={onClose} style={styles.btn} accessibilityRole="button" accessibilityLabel="Cerrar visor">
            <Icon name="close" size={26} color={colors.white} />
          </Pressable>
        </View>
        {item?.caption ? <Text style={[styles.caption, { bottom: insets.bottom + 72 }]}>{item.caption}</Text> : null}
        {items.length > 1 ? (
          <View style={[styles.nav, { bottom: insets.bottom + 16 }]}>
            <Pressable onPress={() => go(current - 1)} disabled={current === 0} style={[styles.btn, current === 0 && { opacity: 0.3 }]} accessibilityRole="button" accessibilityLabel="Anterior">
              <Icon name="chevron-back" size={26} color={colors.white} />
            </Pressable>
            <Pressable onPress={() => go(current + 1)} disabled={current === items.length - 1} style={[styles.btn, current === items.length - 1 && { opacity: 0.3 }]} accessibilityRole="button" accessibilityLabel="Siguiente">
              <Icon name="chevron-forward" size={26} color={colors.white} />
            </Pressable>
          </View>
        ) : null}
    </View>
  );
}

function ViewerYouTube({ url, title }: { url: string; title: string }) {
  const live = useMediaActive();
  const link = parseYouTubeUrl(url);
  return link ? <YouTubePlayer link={link} title={title} live={live} path="/app/eventos" /> : null;
}

function ViewerVideo({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => { p.play(); });
  return <VideoView player={player} style={{ width: '100%', aspectRatio: 16 / 9 }} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'rgba(0,0,0,0.96)' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
  counter: { fontFamily: fonts.bold, color: colors.white, flex: 1, paddingLeft: 4 },
  btn: { width: HIT, height: HIT, borderRadius: HIT / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' },
  nav: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  caption: { position: 'absolute', left: 20, right: 20, color: colors.white, fontFamily: fonts.medium, textAlign: 'center' },
});
