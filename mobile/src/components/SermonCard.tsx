/**
 * Prédica (equivale a SermonCard.astro, RF-15/16):
 * - MP4 → reproductor nativo (expo-video), solo se carga al tocar «reproducir».
 * - YouTube → miniatura con botón; el reproductor (youtube-nocookie.com) se carga al tocar.
 * - Facebook → portada con botón; el reproductor embebido se carga al tocar (fachada).
 *   Enlaces «Compartir» se resuelven; si no se puede, se abre en Facebook.
 * - MP3 → reproductor de audio debajo del texto (también cuando hay video).
 * - Sin archivo ni enlace → «Contenido pendiente».
 * Todo se pausa al cambiar de pestaña o salir de la app (`active`, ver hooks/useMediaActive).
 */
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useMediaActive } from '../hooks/useMediaActive';
import { SITE_URL } from '../lib/config';
import { facebookEmbedSrc, isFacebookHost, parseFacebookUrl, resolveFacebookUrl } from '../lib/facebook';
import { openLink } from '../lib/links';
import { colors, fonts, radius } from '../lib/theme';
import type { Sermon } from '../lib/types';
import { formatDate } from '../lib/utils';
import { isYouTubeHost, parseYouTubeUrl, youtubeEmbedSrc, youtubeThumb, youtubeWatchUrl, type YouTubeLink } from '../lib/youtube';
import { AudioPlayer } from './AudioPlayer';
import { Icon } from './Icon';
import { SmartImage } from './SmartImage';
import { Body, Card } from './ui';

export function SermonCard({ sermon: s, active = true }: { sermon?: Sermon; active?: boolean }) {
  const yt = parseYouTubeUrl(s?.youtubeUrl);
  const live = useMediaActive(active);
  return (
    <Card>
      {s?.videoUrl ? <NativeVideo url={s.videoUrl} cover={s.cover} title={s.title} live={live} />
        : s && yt ? <YouTubeFacade link={yt} sermon={s} live={live} />
          : s?.facebookUrl && parseFacebookUrl(s.facebookUrl) ? <FacebookFacade sermon={s} live={live} />
            : (
              <View>
                <SmartImage src={s?.cover} alt={s?.title ?? 'Prédica pendiente'} label={s?.title ?? 'Prédica próximamente'} />
                <Text style={styles.badge}>{s?.audioUrl ? 'Audio' : 'Contenido pendiente'}</Text>
              </View>
            )}
      <View style={styles.body}>
        {s ? (
          <>
            <Text style={styles.date}>{formatDate(s.date)}</Text>
            <Text style={styles.title} accessibilityRole="header">{s.title}</Text>
            {s.preacher ? <Text style={styles.preacher}>{s.preacher}</Text> : null}
            {s.description ? <Description text={s.description} /> : null}
            {s.audioUrl ? <AudioPlayer url={s.audioUrl} title={s.title} live={live} /> : null}
            {yt ? (
              <Pressable onPress={() => openLink(youtubeWatchUrl(yt), 'youtube', '/app/predicas')} accessibilityRole="link" style={styles.link}>
                <Text style={styles.linkText}>{s.videoUrl ? 'Ver en YouTube' : '¿No se reproduce? Ver en YouTube'}</Text>
                <Icon name="open-outline" size={15} />
              </Pressable>
            ) : null}
            {s.facebookUrl && !yt ? (
              <Pressable onPress={() => openLink(s.facebookUrl!, 'facebook', '/app/predicas')} accessibilityRole="link" style={styles.link}>
                <Text style={styles.linkText}>{s.videoUrl ? 'Ver en Facebook' : '¿No se reproduce? Ver en Facebook'}</Text>
                <Icon name="open-outline" size={15} />
              </Pressable>
            ) : null}
          </>
        ) : (
          <>
            <Text style={styles.date}>Próximamente</Text>
            <Text style={styles.title}>Prédica por publicar</Text>
            <Body muted>Muy pronto compartiremos aquí los mensajes de nuestros cultos.</Body>
          </>
        )}
      </View>
    </Card>
  );
}

/** Descripciones largas se muestran recortadas con «Ver más». */
function Description({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 180 || text.split('\n').length > 4;
  return (
    <View>
      <Body muted numberOfLines={open || !long ? undefined : 4}>{text}</Body>
      {long ? (
        <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.more}>
          <Text style={styles.linkText}>{open ? 'Ver menos' : 'Ver más'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function PlayButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.playWrap} accessibilityRole="button" accessibilityLabel={label}>
      <View style={styles.play}><Icon name="play" size={28} color={colors.onGold} /></View>
    </Pressable>
  );
}

function NativeVideo({ url, cover, title, live }: { url: string; cover?: string | null; title: string; live: boolean }) {
  const [started, setStarted] = useState(false);
  if (!started) {
    return (
      <View>
        <SmartImage src={cover} alt={title} label={title} />
        <PlayButton label={`Reproducir: ${title}`} onPress={() => setStarted(true)} />
      </View>
    );
  }
  return <Player url={url} title={title} live={live} />;
}

function Player({ url, title, live }: { url: string; title: string; live: boolean }) {
  const player = useVideoPlayer(url, (p) => { p.play(); });
  useEffect(() => { if (!live) player.pause(); }, [live, player]);
  return (
    <VideoView
      player={player}
      style={styles.video}
      nativeControls
      contentFit="contain"
      fullscreenOptions={{ enable: true }}
      accessibilityLabel={`Video: ${title}`}
    />
  );
}

/** Solo se permite navegar dentro de Facebook y su CDN; el resto se abre fuera. */
const allowedInPlayer = (url: string) => {
  const host = url.match(/^https:\/\/([^/?#:]+)/i)?.[1]?.toLowerCase();
  return url === 'about:blank' || (!!host && (isFacebookHost(host) || /(^|\.)fbcdn\.net$/.test(host) || /(^|\.)facebook\.net$/.test(host)));
};

function FacebookFacade({ sermon: s, live }: { sermon: Sermon; live: boolean }) {
  const [state, setState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [src, setSrc] = useState<string | null>(null);
  // El reproductor de Facebook no se puede pausar desde fuera: al perder el foco vuelve a la portada.
  const [wasLive, setWasLive] = useState(live);
  if (wasLive !== live) {
    setWasLive(live);
    if (!live && state === 'playing') setState('idle');
  }

  const start = async () => {
    setState('loading');
    const link = await resolveFacebookUrl(s.facebookUrl!);
    if (!link || link.kind === 'share' || link.kind === 'unknown') {
      setState('idle');
      void openLink(s.facebookUrl!, 'facebook', '/app/predicas');
      return;
    }
    setSrc(facebookEmbedSrc(link));
    setState('playing');
  };

  if (state === 'playing' && src) {
    return (
      <View style={styles.video}>
        <WebView
          source={{ uri: src }}
          style={{ flex: 1, backgroundColor: '#000' }}
          allowsFullscreenVideo
          mediaPlaybackRequiresUserAction={false}
          originWhitelist={['https://*']}
          onShouldStartLoadWithRequest={(req) => {
            if (allowedInPlayer(req.url)) return true;
            if (req.url.startsWith('https://')) void openLink(req.url);
            return false;
          }}
          setSupportMultipleWindows={false}
          allowFileAccess={false}
          mixedContentMode="never"
          accessibilityLabel={`Video de Facebook: ${s.title}`}
        />
      </View>
    );
  }

  return (
    <View>
      {s.cover ? (
        <SmartImage src={s.cover} alt={s.title} />
      ) : (
        <View style={styles.poster} importantForAccessibility="no-hide-descendants">
          <Text style={styles.quote}>“</Text>
          <View style={styles.fbTag}><Icon name="logo-facebook" size={14} color={colors.white} /><Text style={styles.fbText}>Video en Facebook</Text></View>
          <Text style={styles.posterTitle} numberOfLines={3}>{s.title}</Text>
        </View>
      )}
      {state === 'loading'
        ? <View style={styles.playWrap}><ActivityIndicator color={colors.gold} size="large" /></View>
        : <PlayButton label={`Reproducir: ${s.title}`} onPress={start} />}
    </View>
  );
}

/* ---------- YouTube ---------- */

const escapeAttr = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** YouTube exige un iframe con «Referer» (error 153 sin él): página mínima servida con baseUrl del sitio. */
export function youtubeHtml(src: string, title: string) {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="strict-origin-when-cross-origin">
<style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%}</style></head>
<body><iframe src="${escapeAttr(src)}" title="${escapeAttr(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></body></html>`;
}

/** La página contenedora y el reproductor; cualquier otro enlace (logo, «Ver en YouTube») se abre fuera. */
const allowedInYouTube = (url: string) => {
  if (url === 'about:blank' || url === SITE_URL || url === `${SITE_URL}/`) return true;
  const m = url.match(/^https:\/\/([^/?#:]+)(\/[^?#]*)?/i);
  return !!m && isYouTubeHost(m[1]) && /^\/embed\//.test(m[2] ?? '');
};

/** Pausa el video mediante la API de mensajes del reproductor (enablejsapi=1); conserva la posición. */
const YT_PAUSE = `(function(){var f=document.querySelector('iframe');if(f&&f.contentWindow){f.contentWindow.postMessage(JSON.stringify({event:'command',func:'pauseVideo',args:[]}),'*');}})();true;`;

function YouTubeFacade({ link, sermon: s, live }: { link: YouTubeLink; sermon: Sermon; live: boolean }) {
  const [playing, setPlaying] = useState(false);
  const web = useRef<ComponentRef<typeof WebView>>(null);
  useEffect(() => { if (!live) web.current?.injectJavaScript(YT_PAUSE); }, [live]);
  if (playing) {
    return (
      <View style={styles.video}>
        <WebView
          ref={web}
          source={{ html: youtubeHtml(`${youtubeEmbedSrc(link)}&enablejsapi=1&origin=${encodeURIComponent(SITE_URL)}`, s.title), baseUrl: `${SITE_URL}/` }}
          style={{ flex: 1, backgroundColor: '#000' }}
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          originWhitelist={['https://*', 'about:*']}
          onShouldStartLoadWithRequest={(req) => {
            if (allowedInYouTube(req.url)) return true;
            if (req.url.startsWith('https://')) void openLink(req.url, 'youtube', '/app/predicas');
            return false;
          }}
          setSupportMultipleWindows
          onOpenWindow={(e) => {
            const target = e.nativeEvent.targetUrl;
            if (target?.startsWith('https://')) void openLink(target, 'youtube', '/app/predicas');
          }}
          javaScriptCanOpenWindowsAutomatically={false}
          allowFileAccess={false}
          mixedContentMode="never"
          geolocationEnabled={false}
          accessibilityLabel={`Video de YouTube: ${s.title}`}
          testID="youtube-player"
        />
      </View>
    );
  }
  return (
    <View>
      <SmartImage src={s.cover ?? youtubeThumb(link)} alt={s.title} label={s.title} />
      <View style={styles.ytTag} importantForAccessibility="no-hide-descendants">
        <Icon name="logo-youtube" size={14} color={colors.white} /><Text style={styles.fbText}>YouTube</Text>
      </View>
      <PlayButton label={`Reproducir: ${s.title}`} onPress={() => setPlaying(true)} />
    </View>
  );
}

export const __test = { allowedInPlayer, allowedInYouTube, youtubeHtml, YT_PAUSE };

const styles = StyleSheet.create({
  body: { padding: 16, gap: 6 },
  date: { fontFamily: fonts.bold, color: colors.gold, fontSize: 13 },
  title: { fontFamily: fonts.display, color: colors.white, fontSize: 20 },
  preacher: { fontFamily: fonts.medium, color: colors.goldLight },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  linkText: { fontFamily: fonts.bold, color: colors.gold },
  more: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  badge: {
    position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.7)', color: colors.white,
    fontFamily: fonts.bold, fontSize: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, overflow: 'hidden',
  },
  playWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  play: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingLeft: 4 },
  video: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  poster: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.surface3, padding: 16, justifyContent: 'flex-end' },
  quote: { position: 'absolute', top: -10, left: 14, fontFamily: fonts.display, fontSize: 96, color: colors.lineGold },
  fbTag: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  ytTag: {
    position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill,
  },
  fbText: { fontFamily: fonts.bold, color: colors.white, fontSize: 12 },
  posterTitle: { fontFamily: fonts.display, color: colors.white, fontSize: 18, paddingRight: 60 },
});
