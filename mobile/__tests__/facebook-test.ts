import { __test as mapTest } from '../src/components/MapEmbed';
import { __test as sermonTest } from '../src/components/SermonCard';
import { facebookEmbedSrc, parseFacebookUrl, resolveFacebookUrl } from '../src/lib/facebook';

describe('parseFacebookUrl', () => {
  it('video de página → formato oficial', () => {
    expect(parseFacebookUrl('https://www.facebook.com/lacosecha/videos/1234567890/')).toEqual({
      kind: 'video', videoId: '1234567890', href: 'https://www.facebook.com/lacosecha/videos/1234567890/',
    });
  });
  it('watch?v= y reel', () => {
    expect(parseFacebookUrl('https://m.facebook.com/watch/?v=9876543210')?.href).toBe('https://www.facebook.com/watch/?v=9876543210');
    expect(parseFacebookUrl('https://www.facebook.com/reel/1122334455')?.kind).toBe('video');
  });
  it('enlaces «Compartir» y fb.watch', () => {
    expect(parseFacebookUrl('https://www.facebook.com/share/v/abc123/')?.kind).toBe('share');
    expect(parseFacebookUrl('https://fb.watch/xyz/')?.kind).toBe('share');
  });
  it('publicaciones', () => {
    expect(parseFacebookUrl('https://www.facebook.com/page/posts/pfbid0abc')?.kind).toBe('post');
  });
  it('rechaza http y otros dominios', () => {
    expect(parseFacebookUrl('http://www.facebook.com/watch/?v=123456')).toBeNull();
    expect(parseFacebookUrl('https://evil.com/facebook.com/videos/123456')).toBeNull();
    expect(parseFacebookUrl('https://facebook.com.evil.com/videos/123456')).toBeNull();
    expect(parseFacebookUrl('no es url')).toBeNull();
  });
});

describe('facebookEmbedSrc', () => {
  it('video y post usan plugins distintos', () => {
    expect(facebookEmbedSrc({ kind: 'video', href: 'https://www.facebook.com/watch/?v=1' })).toContain('/plugins/video.php?href=');
    expect(facebookEmbedSrc({ kind: 'post', href: 'https://www.facebook.com/p/posts/1' })).toContain('/plugins/post.php?href=');
  });
});

describe('resolveFacebookUrl', () => {
  it('usa la URL final tras las redirecciones', async () => {
    const fetcher = jest.fn().mockResolvedValue({ url: 'https://www.facebook.com/lacosecha/videos/5555555555/', ok: true, text: async () => '' });
    const r = await resolveFacebookUrl('https://www.facebook.com/share/v/abc/', fetcher as unknown as typeof fetch);
    expect(r?.kind).toBe('video');
    expect(r?.videoId).toBe('5555555555');
  });
  it('lee og:url si la URL final sigue siendo «Compartir»', async () => {
    const html = '<meta property="og:url" content="https://www.facebook.com/watch/?v=7777777777&amp;x=1" />';
    const fetcher = jest.fn().mockResolvedValue({ url: 'https://www.facebook.com/share/v/abc/', ok: true, text: async () => html });
    const r = await resolveFacebookUrl('https://www.facebook.com/share/v/abc/', fetcher as unknown as typeof fetch);
    expect(r?.videoId).toBe('7777777777');
  });
  it('sin red devuelve el enlace original (se abrirá en Facebook)', async () => {
    const fetcher = jest.fn().mockRejectedValue(new Error('offline'));
    const r = await resolveFacebookUrl('https://fb.watch/xyz/', fetcher as unknown as typeof fetch);
    expect(r?.kind).toBe('share');
  });
  it('los videos directos no hacen peticiones', async () => {
    const fetcher = jest.fn();
    await resolveFacebookUrl('https://www.facebook.com/watch/?v=1234567', fetcher as unknown as typeof fetch);
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe('navegación permitida en WebViews', () => {
  it('el mapa solo carga el modo embebido de Google Maps', () => {
    expect(mapTest.isEmbed('https://maps.google.com/maps?q=12,-85&z=16&output=embed')).toBe(true);
    expect(mapTest.isEmbed('https://www.google.com/maps/embed?pb=x')).toBe(true);
    expect(mapTest.isEmbed('https://www.google.com/maps/place/x')).toBe(false);
    expect(mapTest.isEmbed('https://evil.com/?output=embed')).toBe(false);
  });
  it('el mapa se carga dentro de un iframe (Google lo exige) y escapa la URL', () => {
    const html = mapTest.mapHtml('https://maps.google.com/maps?q=1,2&z=16&output=embed');
    expect(html).toContain('<iframe src="https://maps.google.com/maps?q=1,2&amp;z=16&amp;output=embed"');
    expect(mapTest.mapHtml('https://x/"><script>')).not.toContain('"><script>');
    expect(mapTest.allowed('https://comunidadlacosecha.com/')).toBe(true);
    expect(mapTest.allowed('https://comunidadlacosecha.com/admin')).toBe(false);
  });
  it('el reproductor de Facebook no navega fuera de Facebook', () => {
    expect(sermonTest.allowedInPlayer('https://www.facebook.com/plugins/video.php?href=x')).toBe(true);
    expect(sermonTest.allowedInPlayer('https://video.xx.fbcdn.net/v.mp4')).toBe(true);
    expect(sermonTest.allowedInPlayer('https://evil.com/')).toBe(false);
    expect(sermonTest.allowedInPlayer('https://fbcdn.net.evil.com/')).toBe(false);
  });
});
