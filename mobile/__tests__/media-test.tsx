import { fireEvent, render, screen } from '@testing-library/react-native';
import fs from 'fs';
import path from 'path';
import { EventCalendar } from '../src/components/EventCalendar';
import { AnnouncementList, EventCard } from '../src/components/Lists';
import { coverOf, mediaOf, mediaSummary, stillOf } from '../src/lib/media';
import type { ChurchEvent, MediaItem } from '../src/lib/types';

const YT = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const media: MediaItem[] = [
  { url: 'https://x.com/a.webp', type: 'image' },
  { url: YT, type: 'youtube' },
  { url: 'https://x.com/v.mp4', type: 'video' },
];
const event: ChurchEvent = { id: 'e', title: 'Vigilia', date: '2026-12-31', media, cover: YT };

describe('galería (lib/media)', () => {
  it('usa la galería, y la imagen única en registros anteriores', () => {
    expect(mediaOf({ media, image: 'https://x.com/z.webp' })).toHaveLength(3);
    expect(mediaOf({ media: [], image: 'https://x.com/z.webp' })).toEqual([{ url: 'https://x.com/z.webp', type: 'image' }]);
    expect(mediaOf({ image: null })).toEqual([]);
  });
  it('descarta enlaces de YouTube inválidos', () => {
    expect(mediaOf({ media: [{ url: 'https://evil.com/watch?v=dQw4w9WgXcQ', type: 'youtube' }] })).toEqual([]);
  });
  it('portada, miniatura y resumen', () => {
    expect(coverOf(event)?.type).toBe('youtube');
    expect(coverOf({ media, cover: 'https://x.com/borrada.webp' })?.url).toBe('https://x.com/a.webp');
    expect(stillOf(media[1])).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
    expect(stillOf(media[2])).toBeNull();
    expect(mediaSummary(media)).toBe('1 foto y 2 videos');
  });
  it('es el mismo archivo en el sitio y en la app', () => {
    const read = (p: string) => fs.readFileSync(path.join(__dirname, p), 'utf8').replace(/\r\n/g, '\n');
    expect(read('../src/lib/media.ts')).toBe(read('../../src/lib/media.ts'));
  });
});

describe('eventos y anuncios con galería', () => {
  it('YouTube de portada: el reproductor embebido se carga solo al tocar', async () => {
    await render(<EventCard e={event} />);
    expect(screen.queryByTestId('webview')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Reproducir video: Vigilia'));
    expect(screen.getByTestId('webview').props.accessibilityHint).toContain('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    await fireEvent.press(screen.getByLabelText('Cerrar visor'));
    expect(screen.queryByTestId('webview')).toBeNull();
  });
  it('las miniaturas abren cada elemento, y el MP4 usa el reproductor nativo', async () => {
    await render(<EventCard e={event} />);
    expect(screen.getByLabelText('Abrir foto 1 de 3: Vigilia')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Abrir video 3 de 3: Vigilia'));
    expect(screen.getByText('Vigilia · 3 / 3')).toBeTruthy();
    expect(screen.getByTestId('video-view')).toBeTruthy();
  });
  it('anuncio con varias imágenes; sin imágenes no deja espacio vacío', async () => {
    await render(<AnnouncementList items={[
      { id: 'a', title: 'Campaña', body: 'x', date: '2026-12-01', media: [media[0], { url: 'https://x.com/b.webp', type: 'image' }] },
      { id: 'b', title: 'Aviso', body: 'y', date: '2026-11-01' },
    ]} />);
    expect(screen.getByLabelText('Abrir foto 2 de 2: Campaña')).toBeTruthy();
    expect(screen.queryByLabelText('Aviso')).toBeNull();
  });
  it('el calendario muestra la galería en la vista del día', async () => {
    await render(<EventCalendar events={[event]} schedules={[]} initialDate="2026-12-31" />);
    await fireEvent.press(screen.getByText('Día'));
    expect(screen.getByLabelText('Abrir video 2 de 3: Vigilia')).toBeTruthy();
  });
});
