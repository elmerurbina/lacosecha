import { __test } from '../src/components/SermonCard';
import { formatClock } from '../src/components/AudioPlayer';
import { toSermon } from '../src/lib/content';
import { parseYouTubeUrl, youtubeEmbedSrc, youtubeThumb, youtubeWatchUrl } from '../src/lib/youtube';

const ID = 'dQw4w9WgXcQ';

describe('parseYouTubeUrl', () => {
  it.each([
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?feature=share&v=${ID}`,
    `https://m.youtube.com/watch?v=${ID}&list=PL123`,
    `https://music.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=abcDEF`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/live/${ID}?feature=shared`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `  https://youtu.be/${ID}  `,
  ])('reconoce %s', (url) => {
    expect(parseYouTubeUrl(url)?.id).toBe(ID);
  });

  it.each([
    null, '', 'no es un enlace',
    `http://www.youtube.com/watch?v=${ID}`, // sin https
    `https://evil.com/watch?v=${ID}`,
    `https://youtube.com.evil.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?v=corto`,
    `https://www.youtube.com/watch?v=${ID}"><script>`,
    'https://www.youtube.com/@lacosecha',
    'https://www.youtube.com/playlist?list=PL123',
    'javascript:alert(1)',
  ])('rechaza %s', (url) => {
    expect(parseYouTubeUrl(url as string)).toBeNull();
  });

  it('lee el tiempo de inicio', () => {
    expect(parseYouTubeUrl(`https://youtu.be/${ID}?t=90`)?.start).toBe(90);
    expect(parseYouTubeUrl(`https://www.youtube.com/watch?v=${ID}&t=1h2m3s`)?.start).toBe(3723);
    expect(parseYouTubeUrl(`https://www.youtube.com/embed/${ID}?start=45`)?.start).toBe(45);
    expect(parseYouTubeUrl(`https://youtu.be/${ID}?t=abc`)?.start).toBeUndefined();
  });

  it('genera los enlaces del reproductor, la miniatura y YouTube', () => {
    const l = { id: ID, start: 30 };
    expect(youtubeEmbedSrc(l)).toBe(`https://www.youtube-nocookie.com/embed/${ID}?playsinline=1&rel=0&autoplay=1&start=30`);
    expect(youtubeEmbedSrc({ id: ID }, false)).toBe(`https://www.youtube-nocookie.com/embed/${ID}?playsinline=1&rel=0`);
    expect(youtubeThumb(l)).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
    expect(youtubeWatchUrl(l)).toBe(`https://www.youtube.com/watch?v=${ID}&t=30s`);
  });
});

describe('Reproductor de YouTube en la app', () => {
  const { allowedInYouTube, youtubeHtml } = __test;
  it('solo deja cargar el reproductor; el resto se abre fuera', () => {
    expect(allowedInYouTube(`https://www.youtube-nocookie.com/embed/${ID}?autoplay=1`)).toBe(true);
    expect(allowedInYouTube('https://comunidadlacosecha.com/')).toBe(true);
    expect(allowedInYouTube(`https://www.youtube.com/watch?v=${ID}`)).toBe(false);
    expect(allowedInYouTube('https://accounts.google.com/')).toBe(false);
    expect(allowedInYouTube('https://evil.com/embed/x')).toBe(false);
    expect(allowedInYouTube('http://www.youtube.com/embed/x')).toBe(false);
  });
  it('escapa el título y el enlace dentro de la página', () => {
    const html = youtubeHtml('https://www.youtube-nocookie.com/embed/x?a=1&b=2', 'Fe "y" <obras>');
    expect(html).toContain('a=1&amp;b=2');
    expect(html).toContain('title="Fe &quot;y&quot; &lt;obras>"');
    expect(html).not.toContain('<obras>');
  });
});

describe('Prédicas desde Supabase', () => {
  it('lee las columnas nuevas y resuelve rutas relativas', () => {
    const s = toSermon({ id: '1', title: 'T', date: '2026-01-01', video_url: null, audio_url: '/media/a.mp3', youtube_url: `https://youtu.be/${ID}`, facebook_url: null, cover: null } as never);
    expect(s.audioUrl).toBe('https://comunidadlacosecha.com/media/a.mp3');
    expect(s.youtubeUrl).toBe(`https://youtu.be/${ID}`);
    expect(s.videoUrl).toBeNull();
  });
  it('funciona sin las columnas nuevas (antes de la migración 006)', () => {
    const s = toSermon({ id: '1', title: 'T', date: '2026-01-01', video_url: 'https://x.com/v.mp4' } as never);
    expect(s.videoUrl).toBe('https://x.com/v.mp4');
    expect(s.audioUrl).toBeNull();
    expect(s.youtubeUrl).toBeNull();
  });
  it('no acepta audio por http', () => {
    expect(toSermon({ id: '1', title: 'T', date: '2026-01-01', audio_url: 'http://x.com/a.mp3' } as never).audioUrl).toBeNull();
  });
});

describe('formatClock', () => {
  it.each([[0, '0:00'], [5, '0:05'], [75, '1:15'], [3725, '1:02:05'], [-3, '0:00'], [NaN, '0:00']])('%s → %s', (s, out) => {
    expect(formatClock(s)).toBe(out);
  });
});
