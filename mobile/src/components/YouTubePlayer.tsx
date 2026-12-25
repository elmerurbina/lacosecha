/** Reproductor embebido de YouTube (youtube-nocookie.com) para prédicas y eventos. Se monta solo al tocar «reproducir». */
import { useEffect, useRef, type ComponentRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { SITE_URL } from '../lib/config';
import { openLink } from '../lib/links';
import { isYouTubeHost, youtubeEmbedSrc, type YouTubeLink } from '../lib/youtube';

const escapeAttr = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** YouTube exige un iframe con «Referer» (error 153 sin él): página mínima servida con baseUrl del sitio. */
export function youtubeHtml(src: string, title: string) {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="strict-origin-when-cross-origin">
<style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%}</style></head>
<body><iframe src="${escapeAttr(src)}" title="${escapeAttr(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></body></html>`;
}

/** La página contenedora y el reproductor; cualquier otro enlace (logo, «Ver en YouTube») se abre fuera. */
export const allowedInYouTube = (url: string) => {
  if (url === 'about:blank' || url === SITE_URL || url === `${SITE_URL}/`) return true;
  const m = url.match(/^https:\/\/([^/?#:]+)(\/[^?#]*)?/i);
  return !!m && isYouTubeHost(m[1]) && /^\/embed\//.test(m[2] ?? '');
};

/** Pausa el video mediante la API de mensajes del reproductor (enablejsapi=1); conserva la posición. */
export const YT_PAUSE = `(function(){var f=document.querySelector('iframe');if(f&&f.contentWindow){f.contentWindow.postMessage(JSON.stringify({event:'command',func:'pauseVideo',args:[]}),'*');}})();true;`;

type Props = { link: YouTubeLink; title: string; live: boolean; path: string };

export function YouTubePlayer({ link, title, live, path }: Props) {
  const web = useRef<ComponentRef<typeof WebView>>(null);
  useEffect(() => { if (!live) web.current?.injectJavaScript(YT_PAUSE); }, [live]);
  return (
    <View style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' }}>
      <WebView
        ref={web}
        source={{ html: youtubeHtml(`${youtubeEmbedSrc(link)}&enablejsapi=1&origin=${encodeURIComponent(SITE_URL)}`, title), baseUrl: `${SITE_URL}/` }}
        style={{ flex: 1, backgroundColor: '#000' }}
        allowsFullscreenVideo
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        originWhitelist={['https://*', 'about:*']}
        onShouldStartLoadWithRequest={(req) => {
          if (allowedInYouTube(req.url)) return true;
          if (req.url.startsWith('https://')) void openLink(req.url, 'youtube', path);
          return false;
        }}
        setSupportMultipleWindows
        onOpenWindow={(e) => {
          const target = e.nativeEvent.targetUrl;
          if (target?.startsWith('https://')) void openLink(target, 'youtube', path);
        }}
        javaScriptCanOpenWindowsAutomatically={false}
        allowFileAccess={false}
        mixedContentMode="never"
        geolocationEnabled={false}
        accessibilityLabel={`Video de YouTube: ${title}`}
        testID="youtube-player"
      />
    </View>
  );
}
