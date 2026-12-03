import { resolveUrl, isConfigured, SUPABASE_URL } from '../src/lib/config';
import { siteInfo } from '../src/lib/seed';
import { formatDate, formatTime, hasCoords, links, nowInManagua, socialHandle } from '../src/lib/utils';

describe('formatTime', () => {
  it.each([
    ['17:30', '5:30 PM'],
    ['00:05', '12:05 AM'],
    ['12:00', '12:00 PM'],
    ['09:00', '9:00 AM'],
  ])('%s → %s', (input, out) => expect(formatTime(input)).toBe(out));

  it('devuelve vacío sin hora o con valor inválido', () => {
    expect(formatTime(undefined)).toBe('');
    expect(formatTime('abc')).toBe('');
  });
});

describe('formatDate', () => {
  it('formatea en español', () => expect(formatDate('2025-12-20')).toBe('20 de diciembre de 2025'));
  it('no rompe con fechas inválidas', () => expect(formatDate('xx')).toBe('xx'));
});

describe('nowInManagua', () => {
  it('usa UTC-6 sin depender de la zona del teléfono', () => {
    // 2026-01-05 03:30 UTC = 2026-01-04 21:30 en Managua (domingo)
    const t = nowInManagua(new Date(Date.UTC(2026, 0, 5, 3, 30)));
    expect(t.iso).toBe('2026-01-04');
    expect(t.dow).toBe(0);
    expect(t.minutes).toBe(21 * 60 + 30);
  });
});

describe('hasCoords', () => {
  it('acepta coordenadas válidas', () => expect(hasCoords({ lat: 12.1, lng: -85.3 })).toBe(true));
  it.each([null, undefined, {}, { lat: null, lng: 1 }, { lat: 200, lng: 0 }, { lat: 'x', lng: 1 }])('rechaza %p', (v) =>
    expect(hasCoords(v)).toBe(false));
});

describe('links', () => {
  const l = links(siteInfo);
  it('arma WhatsApp con el saludo', () => {
    expect(l.whatsapp).toMatch(/^https:\/\/wa\.me\/50557893565\?text=/);
    expect(decodeURIComponent(l.whatsapp)).toContain('Comunidad Evangélica La Cosecha');
  });
  it('quita espacios del teléfono', () => expect(l.phone).toBe('tel:+50557893565'));
  it('usa coordenadas exactas para cómo llegar', () => expect(l.directions).toContain('destination=12.11'));
  it('usa la dirección cuando no hay coordenadas', () => {
    const noLoc = links({ ...siteInfo, location: null });
    expect(noLoc.maps).toContain(encodeURIComponent('Juigalpa'));
  });
});

describe('socialHandle', () => {
  it('extrae el usuario', () => {
    expect(socialHandle('https://www.instagram.com/c.e.lacosecha', 'IG')).toBe('@c.e.lacosecha');
    expect(socialHandle('https://www.tiktok.com/@c_e_lacosecha', 'TT')).toBe('@c_e_lacosecha');
    expect(socialHandle('https://example.com', 'X')).toBe('X');
  });
});

describe('config', () => {
  it('lee Supabase desde app.json', () => {
    expect(isConfigured).toBe(true);
    expect(SUPABASE_URL).toMatch(/^https:\/\/.+\.supabase\.co$/);
  });
  it('resuelve rutas del sitio y respeta URL completas', () => {
    expect(resolveUrl('/images/a.jpg')).toBe('https://comunidadlacosecha.com/images/a.jpg');
    expect(resolveUrl('https://x.supabase.co/a.webp')).toBe('https://x.supabase.co/a.webp');
    expect(resolveUrl('javascript:alert(1)')).toBeNull();
    expect(resolveUrl(null)).toBeNull();
  });
});
