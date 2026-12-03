/**
 * Reproductor de audio (MP3) para prédicas.
 * - El archivo solo se descarga cuando la persona toca «Escuchar».
 * - Una sola prédica suena a la vez; se pausa al cambiar de pestaña o salir de la app (no hay reproducción
 *   en segundo plano, así la app no necesita permisos de servicio en primer plano).
 * - Accesible: botones con nombre y barra «ajustable» (deslizar arriba/abajo con TalkBack = ±15 s).
 */
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioPlayer as Player } from 'expo-audio';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, HIT, radius } from '../lib/theme';
import { Icon } from './Icon';

const STEP = 15;

/** 75 → «1:15»; 3725 → «1:02:05». */
export function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return `${h ? `${h}:` : ''}${mm}:${String(r).padStart(2, '0')}`;
}

/** Texto para lectores de pantalla: «1 minuto 15 segundos». */
function spoken(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const part = (n: number, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : '');
  return [part(h, 'hora', 'horas'), part(m, 'minuto', 'minutos'), part(r, 'segundo', 'segundos')].filter(Boolean).join(' ') || '0 segundos';
}

// Solo un audio a la vez dentro de la app.
let active: Player | null = null;
let modeSet = false;

/** `live`: falso cuando la pantalla no está visible o la app pasó a segundo plano (se pausa). */
export function AudioPlayer({ url, title, live = true }: { url: string; title: string; live?: boolean }) {
  const [started, setStarted] = useState(false);
  if (!started) {
    return (
      <Pressable
        onPress={() => setStarted(true)}
        style={({ pressed }) => [styles.box, styles.start, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`Escuchar el audio: ${title}`}
        testID="audio-start"
      >
        <View style={styles.playBtn}><Icon name="headset" size={22} color={colors.onGold} /></View>
        <Text style={styles.startText}>Escuchar el audio</Text>
      </Pressable>
    );
  }
  return <ActivePlayer url={url} title={title} live={live} />;
}

function ActivePlayer({ url, title, live }: { url: string; title: string; live: boolean }) {
  const player = useAudioPlayer(url, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);
  const [width, setWidth] = useState(0);

  const play = () => {
    if (active && active !== player) { try { active.pause(); } catch { /* ya liberado */ } }
    active = player;
    if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.5)) void player.seekTo(0);
    player.play();
  };

  useEffect(() => {
    if (!modeSet) {
      modeSet = true;
      void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'doNotMix' }).catch(() => { modeSet = false; });
    }
    play();
    return () => { if (active === player) active = null; };
    // Solo al montar: el reproductor se crea una vez por URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player]);

  useEffect(() => { if (!live) player.pause(); }, [live, player]);

  const duration = status.duration || 0;
  const current = Math.min(status.currentTime || 0, duration || Infinity);
  const ratio = duration > 0 ? current / duration : 0;
  const seekBy = (d: number) => { if (duration > 0) void player.seekTo(Math.max(0, Math.min(duration, current + d))); };
  const loading = !status.isLoaded || (status.isBuffering && !status.playing);

  return (
    <View style={styles.box} testID="audio-player">
      <View style={styles.row}>
        <Pressable
          onPress={() => (status.playing ? player.pause() : play())}
          style={({ pressed }) => [styles.playBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={status.playing ? `Pausar: ${title}` : `Reproducir: ${title}`}
          hitSlop={4}
        >
          {loading && !status.playing
            ? <ActivityIndicator color={colors.onGold} />
            : <Icon name={status.playing ? 'pause' : 'play'} size={22} color={colors.onGold} />}
        </Pressable>
        <View style={styles.track}>
          <Pressable
            onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
            onPress={(e) => { if (width > 0 && duration > 0) void player.seekTo((e.nativeEvent.locationX / width) * duration); }}
            style={styles.barHit}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="Posición del audio"
            accessibilityValue={{ min: 0, max: Math.round(duration), now: Math.round(current), text: `${spoken(current)} de ${spoken(duration)}` }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) => seekBy(e.nativeEvent.actionName === 'increment' ? STEP : -STEP)}
          >
            <View style={styles.bar}><View style={[styles.fill, { width: `${ratio * 100}%` }]} /></View>
          </Pressable>
          <Text style={styles.time} importantForAccessibility="no">
            {formatClock(current)} / {duration > 0 ? formatClock(duration) : '--:--'}
          </Text>
        </View>
      </View>
      <View style={styles.row}>
        <SkipButton icon="play-back" label={`Retroceder ${STEP} segundos`} onPress={() => seekBy(-STEP)} />
        <SkipButton icon="play-forward" label={`Adelantar ${STEP} segundos`} onPress={() => seekBy(STEP)} />
      </View>
    </View>
  );
}

function SkipButton({ icon, label, onPress }: { icon: 'play-back' | 'play-forward'; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.skip, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={18} color={colors.goldLight} />
      <Text style={styles.skipText}>{STEP} s</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 8, padding: 12, gap: 8, borderRadius: radius.md, backgroundColor: colors.surface3, borderWidth: 1, borderColor: colors.lineGold },
  start: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  startText: { fontFamily: fonts.bold, color: colors.white, fontSize: 15 },
  pressed: { opacity: 0.75 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  playBtn: { width: HIT, height: HIT, borderRadius: HIT / 2, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  track: { flex: 1, gap: 2 },
  barHit: { height: 32, justifyContent: 'center' },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.gold },
  time: { fontFamily: fonts.medium, color: colors.muted, fontSize: 12, fontVariant: ['tabular-nums'] },
  skip: { minHeight: HIT, minWidth: HIT, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  skipText: { fontFamily: fonts.bold, color: colors.goldLight, fontSize: 13 },
});
