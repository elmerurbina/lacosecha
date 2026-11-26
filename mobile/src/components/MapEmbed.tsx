/**
 * Mapa embebido de Google Maps (sin clave de API ni permiso de ubicación).
 * Google exige que el modo «embed» se cargue dentro de un <iframe>, igual que en el sitio,
 * así que el WebView recibe una página mínima con el iframe.
 * Cualquier navegación fuera del mapa («Ver mapa más grande», «Cómo llegar»)
 * se abre en la app de Google Maps o el navegador, nunca dentro de la app.
 */
import { useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { SITE_URL } from '../lib/config';
import { colors, radius } from '../lib/theme';

const isEmbed = (url: string) =>
  /^https:\/\/(maps|www)\.google\.[a-z.]+\/maps(\/embed)?\?.*output=embed/i.test(url) ||
  /^https:\/\/www\.google\.[a-z.]+\/maps\/embed/i.test(url);

/** La página contenedora (baseUrl del sitio) y about:blank también se permiten. */
const allowed = (url: string) => isEmbed(url) || url === 'about:blank' || url === `${SITE_URL}/` || url === SITE_URL;

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function mapHtml(url: string) {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:#252320}iframe{border:0;width:100%;height:100%}</style></head>
<body><iframe src="${escapeAttr(url)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></body></html>`;
}

export function MapEmbed({ url, title, height = 220 }: { url: string; title: string; height?: number }) {
  const [loading, setLoading] = useState(true);
  if (!isEmbed(url)) return null;
  return (
    <View style={[styles.box, { height }]} accessible accessibilityLabel={title} accessibilityRole="image">
      <WebView
        source={{ html: mapHtml(url), baseUrl: `${SITE_URL}/` }}
        style={styles.web}
        originWhitelist={['https://*', 'about:*']}
        onLoadEnd={() => setLoading(false)}
        onShouldStartLoadWithRequest={(req) => {
          if (allowed(req.url)) return true;
          if (req.url.startsWith('https://')) void Linking.openURL(req.url);
          return false;
        }}
        setSupportMultipleWindows
        onOpenWindow={(e) => {
          const target = e.nativeEvent.targetUrl;
          if (target?.startsWith('https://')) void Linking.openURL(target);
        }}
        nestedScrollEnabled
        allowFileAccess={false}
        javaScriptCanOpenWindowsAutomatically={false}
        mixedContentMode="never"
        thirdPartyCookiesEnabled={false}
        geolocationEnabled={false}
        androidLayerType="hardware"
      />
      {loading ? <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.gold} /> : null}
    </View>
  );
}

export const __test = { isEmbed, allowed, mapHtml };

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.lineGold, backgroundColor: colors.surface3 },
  web: { flex: 1, backgroundColor: colors.surface3 },
});
