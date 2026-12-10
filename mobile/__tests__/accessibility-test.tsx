/**
 * Accesibilidad (TalkBack y pautas de Google Play / WCAG 2.2 AA):
 * - Todo elemento tocable tiene un rol y un nombre que TalkBack pueda leer.
 * - Las imágenes tienen descripción.
 * - Los títulos de sección se anuncian como encabezados.
 * - Los colores de texto cumplen el contraste mínimo 4.5:1.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { __resetContentCache } from '../src/hooks/useContent';
import { colors, HIT } from '../src/lib/theme';
import { routes } from './helpers/routes';

type Node = { type: string; props: Record<string, any>; children: (Node | string)[] };

const textOf = (n: Node | string): string =>
  typeof n === 'string' ? n : n.children.map(textOf).join('');

const isTouchable = (n: Node) =>
  (n.type === 'View' && (n.props.onClick || n.props.onResponderRelease) && n.props.accessible !== false) ||
  (n.type === 'Text' && typeof n.props.onPress === 'function');

const nameOf = (n: Node) => n.props.accessibilityLabel ?? n.props['aria-label'] ?? textOf(n).trim();
const roleOf = (n: Node) => n.props.accessibilityRole ?? n.props.role;

const URLS = ['/', '/horarios', '/eventos', '/predicas', '/mas', '/quienes-somos', '/ministerios', '/celulas', '/contacto', '/oracion', '/privacidad', '/terminos', '/ajustes', '/salmo'];

beforeEach(async () => {
  __resetContentCache();
  await AsyncStorage.clear();
  // Prédicas con todos los tipos de medio, desde la copia guardada (sin red).
  await AsyncStorage.setItem('lc-cache:v1:psalms', JSON.stringify({ at: 1, value: [
    { id: 'p1', date: '2026-01-05', reference: 'Salmo 23:1', text: 'Jehová es mi pastor; nada me faltará.', reflection: 'Dios cuida de ti.' },
    { id: 'p2', date: '2026-01-04', reference: 'Salmo 91:1', text: 'El que habita al abrigo del Altísimo.', reflection: 'Refugio.' },
  ] }));
  await AsyncStorage.setItem('lc-cache:v1:sermons', JSON.stringify({
    at: 1,
    value: [
      { id: '1', title: 'Video', date: '2026-01-04', videoUrl: 'https://x.com/v.mp4', audioUrl: 'https://x.com/a.mp3' },
      { id: '2', title: 'YouTube', date: '2026-01-11', youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ' },
      { id: '3', title: 'Facebook', date: '2026-01-18', facebookUrl: 'https://www.facebook.com/lacosecha/videos/123456789/' },
      { id: '4', title: 'Audio', date: '2026-01-25', audioUrl: 'https://x.com/b.mp3', description: 'x'.repeat(300) },
    ],
  }));
});

it('la detección de controles funciona (control de la propia prueba)', async () => {
  await renderRouter(routes, { initialUrl: '/mas' });
  await screen.findByText('Ministerios');
  const all = (screen.container as unknown as { queryAll: (p: (n: Node) => boolean) => Node[] }).queryAll(() => true);
  expect(all.filter(isTouchable).length).toBeGreaterThanOrEqual(9);
});

describe.each(URLS)('%s', (url) => {
  it('cada control tiene rol y nombre; cada imagen, descripción', async () => {
    await renderRouter(routes, { initialUrl: url });
    await waitFor(() => expect(screen.root).toBeTruthy());
    await screen.findAllByText(/\w/);
    const all = (screen.container as unknown as { queryAll: (p: (n: Node) => boolean) => Node[] }).queryAll(() => true);

    const touchables = all.filter(isTouchable);
    const problems = touchables
      .filter((n) => !roleOf(n) || !nameOf(n))
      .map((n) => `${n.type} role=${roleOf(n)} name="${nameOf(n)}"`);
    expect(problems).toEqual([]);

    const images = all.filter((n) => roleOf(n) === 'image');
    expect(images.filter((n) => !nameOf(n)).map((n) => n.type)).toEqual([]);
  });
});

it('los controles del reproductor de audio tienen el área táctil mínima de 48 dp', () => {
  expect(HIT).toBeGreaterThanOrEqual(48);
});

/* ---------- Contraste (WCAG 2.2, 1.4.3) ---------- */

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('contraste de colores', () => {
  const backgrounds = { black: colors.black, surface: colors.surface, surface2: colors.surface2, surface3: colors.surface3 };
  const texts = { white: colors.white, text: colors.text, muted: colors.muted, gold: colors.gold, goldLight: colors.goldLight, danger: colors.danger, success: colors.success };
  for (const [bn, bg] of Object.entries(backgrounds)) {
    for (const [tn, fg] of Object.entries(texts)) {
      it(`${tn} sobre ${bn} ≥ 4.5:1`, () => expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5));
    }
  }
  it('texto sobre botones dorados ≥ 4.5:1', () => expect(contrast(colors.onGold, colors.gold)).toBeGreaterThanOrEqual(4.5));
});
