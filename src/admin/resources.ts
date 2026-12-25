/**
 * Definición declarativa de los catálogos administrables.
 * Agregar un nuevo módulo = agregar un objeto aquí (RNF-36/37).
 */
import { h, fmtDate, fmtTime, DAYS } from './dom';
import { psalmSendButton, psalmStatus } from './psalms';
import { coverOf, isVideo, mediaOf, stillOf } from '../lib/media';

export type FieldType =
  | 'text' | 'textarea' | 'number' | 'date' | 'time' | 'select' | 'checkbox' | 'list' | 'image' | 'video' | 'url' | 'geo' | 'gallery' | 'facebook' | 'audio' | 'youtube';

export interface Field {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  max?: number;
  min?: number;
  step?: string;
  help?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  folder?: string;
  pattern?: string;
  full?: boolean;
  /** Solo para type "geo": columnas donde se guardan latitud y longitud. */
  latKey?: string;
  lngKey?: string;
  /** Solo para type "gallery": acepta solo fotos, o también enlaces de YouTube. */
  photosOnly?: boolean;
  youtube?: boolean;
}

export interface Column {
  key: string;
  label: string;
  render?: (row: Row) => Node | string;
}

export type Row = Record<string, any>;

export interface Resource {
  path: string;
  table: string;
  title: string;
  singular: string;
  icon: string;
  /** "slug": id de texto generado desde `slugFrom`; "uuid": lo genera la base de datos */
  idType: 'slug' | 'uuid';
  slugFrom?: string;
  order: { column: string; ascending: boolean }[];
  columns: Column[];
  fields: Field[];
  search: string[];
  defaults: Row;
  hasPublish?: boolean;
  description?: string;
  validate?: (row: Row) => string | null;
  /** Botón extra en cada fila del listado (p. ej. «Enviar notificación»). `update` redibuja la fila. */
  rowAction?: (row: Row, update: (patch: Row) => void) => Node | null;
  /** Genera la portada desde un fotograma del video subido si no hay una. */
  autoCover?: { video: string; cover: string };
}

const thumb = (url?: string | null) =>
  url
    ? h('img', { class: 'thumb', src: url, alt: '', loading: 'lazy',
        onerror: (e: Event) => (e.target as HTMLElement).replaceWith(h('span', { class: 'thumb thumb--empty', 'aria-hidden': 'true' })) })
    : h('span', { class: 'thumb thumb--empty', 'aria-hidden': 'true' });

/** Miniatura de la portada (foto o video) de un registro con galería. */
const coverThumb = (r: Row) => {
  const item = coverOf(r);
  return item?.type === 'video'
    ? h('video', { class: 'thumb', src: `${item.url}#t=0.5`, muted: true, preload: 'metadata', playsInline: true })
    : thumb(stillOf(item));
};
const mediaCount = (r: Row) => {
  const list = mediaOf(r);
  if (!list.length) return 'Sin fotos';
  const v = list.filter(isVideo).length, p = list.length - v;
  return [p ? `${p} ${p === 1 ? 'foto' : 'fotos'}` : '', v ? `${v} ${v === 1 ? 'video' : 'videos'}` : ''].filter(Boolean).join(' · ');
};

const ICON_OPTIONS = [
  ['flame', 'Llama (jóvenes)'], ['book', 'Libro (enseñanza)'], ['sprout', 'Brote (discipulado)'],
  ['heart', 'Corazón (servicio)'], ['megaphone', 'Megáfono (evangelismo)'], ['music', 'Música (alabanza)'],
  ['hands', 'Manos (oración)'], ['monitor', 'Pantalla (multimedia)'], ['users', 'Personas (general)'],
].map(([value, label]) => ({ value, label }));

const published: Field = { key: 'published', label: 'Publicado (visible en el sitio)', type: 'checkbox' };

export const RESOURCES: Resource[] = [
  {
    path: 'salmos', table: 'daily_psalms', title: 'Salmo del día', singular: 'salmo', icon: 'book',
    description: 'Cada salmo se muestra en la app desde su fecha y, si está activado, se envía como notificación a los teléfonos con la app instalada a la hora indicada (hora de Nicaragua).',
    idType: 'uuid',
    order: [{ column: 'date', ascending: false }],
    search: ['reference', 'text', 'reflection'],
    defaults: { send_time: '06:00', notify: true, published: true },
    hasPublish: true,
    columns: [
      { key: 'reference', label: 'Salmo' },
      { key: 'date', label: 'Fecha', render: (r) => `${fmtDate(r.date)} · ${fmtTime(r.send_time)}` },
      { key: 'notified_at', label: 'Notificación', render: (r) => psalmStatus(r) },
    ],
    fields: [
      { key: 'reference', label: 'Salmo (cita)', type: 'text', required: true, max: 80, placeholder: 'Salmo 23:1-3',
        help: 'Aparece como título en la app y al inicio de la notificación.' },
      { key: 'date', label: 'Fecha', type: 'date', required: true, help: 'Solo puede haber un salmo por día. Antes de esa fecha no se ve en la app.' },
      { key: 'send_time', label: 'Hora de la notificación', type: 'time', required: true, help: 'Hora de Nicaragua: revisa si es a. m. o p. m. Se envía sola en uno o dos minutos; si la hora de hoy ya pasó, se envía enseguida. Si cambias la fecha, o pones una hora que aún no llega, se vuelve a enviar.' },
      { key: 'text', label: 'Texto del salmo', type: 'textarea', required: true, max: 3000, full: true,
        placeholder: 'Jehová es mi pastor; nada me faltará…' },
      { key: 'reflection', label: 'Reflexión', type: 'textarea', required: true, max: 4000, full: true },
      { key: 'notify', label: 'Enviar notificación a la app en la fecha y hora indicadas', type: 'checkbox' },
      { key: 'published', label: 'Publicado (visible en la app desde su fecha)', type: 'checkbox' },
    ],
    validate: (r) => String(r.reference ?? '').length < 3 ? 'La cita del salmo es demasiado corta.'
      : String(r.text ?? '').length < 10 ? 'El texto del salmo debe tener al menos 10 caracteres.'
      : String(r.reflection ?? '').length < 10 ? 'La reflexión debe tener al menos 10 caracteres.' : null,
    rowAction: (row, update) => psalmSendButton(row, update),
  },
  {
    path: 'horarios', table: 'schedules', title: 'Horarios de culto', singular: 'horario', icon: 'clock',
    description: 'Cultos, reuniones y actividades semanales. Se muestran en Inicio, Horarios y el calendario.',
    idType: 'slug', slugFrom: 'title',
    order: [{ column: 'day', ascending: true }, { column: 'time', ascending: true }],
    search: ['title', 'description'],
    defaults: { day: 0, time: '18:00', featured: false, published: true },
    hasPublish: true,
    columns: [
      { key: 'title', label: 'Actividad' },
      { key: 'day', label: 'Día', render: (r) => DAYS[r.day] },
      { key: 'time', label: 'Hora', render: (r) => fmtTime(r.time) },
    ],
    fields: [
      { key: 'title', label: 'Nombre de la actividad', type: 'text', required: true, max: 80, full: true },
      { key: 'day', label: 'Día', type: 'select', required: true, options: DAYS.map((d, i) => ({ value: String(i), label: d })) },
      { key: 'time', label: 'Hora', type: 'time', required: true },
      { key: 'description', label: 'Descripción breve', type: 'textarea', max: 200, full: true },
      { key: 'featured', label: 'Destacar (culto principal)', type: 'checkbox' },
      published,
    ],
  },
  {
    path: 'ministerios', table: 'ministries', title: 'Ministerios', singular: 'ministerio', icon: 'users',
    description: 'Catálogo de ministerios con su descripción, responsables y actividades.',
    idType: 'slug', slugFrom: 'name',
    order: [{ column: 'position', ascending: true }],
    search: ['name', 'summary'],
    defaults: { icon: 'users', position: 0, leaders: [], activities: [], published: true },
    hasPublish: true,
    columns: [
      { key: 'image', label: '', render: (r) => coverThumb(r) },
      { key: 'name', label: 'Ministerio' },
      { key: 'media', label: 'Galería', render: (r) => mediaCount(r) },
      { key: 'leaders', label: 'Responsables', render: (r) => (r.leaders ?? []).join(', ') || '—' },
      { key: 'position', label: 'Orden' },
    ],
    fields: [
      { key: 'name', label: 'Nombre', type: 'text', required: true, max: 80, full: true },
      { key: 'summary', label: 'Resumen (se ve en la tarjeta)', type: 'text', required: true, max: 140, full: true },
      { key: 'description', label: 'Descripción completa (botón «Ver más»)', type: 'textarea', required: true, max: 1500, full: true },
      { key: 'leaders', label: 'Responsables', type: 'list', help: 'Uno por línea.' },
      { key: 'activities', label: 'Actividades', type: 'list', help: 'Una por línea. Ej.: Reunión · Viernes 6:00 PM' },
      { key: 'icon', label: 'Ícono', type: 'select', options: ICON_OPTIONS },
      { key: 'position', label: 'Orden de aparición', type: 'number', min: 0, max: 999 },
      { key: 'media', label: 'Fotos y videos', type: 'gallery', folder: 'ministerios', full: true,
        help: 'Sube varias fotos (JPG, PNG, WebP) y videos MP4 de hasta 50 MB. Marca con «Usar de portada» la foto o el video que se verá en la tarjeta.' },
      published,
    ],
  },
  {
    path: 'celulas', table: 'cell_groups', title: 'Células', singular: 'célula', icon: 'pin',
    description: 'Grupos de crecimiento en hogares. Se muestran en la página «Células» con su foto, descripción y ubicación.',
    idType: 'slug', slugFrom: 'title',
    order: [{ column: 'position', ascending: true }],
    search: ['title', 'host'],
    defaults: { position: 0, published: true },
    hasPublish: true,
    columns: [
      { key: 'image', label: '', render: (r) => thumb(r.image) },
      { key: 'title', label: 'Célula', render: (r) => r.title || `Célula ${r.host}` },
      { key: 'host', label: 'Anfitrión' },
      { key: 'lat', label: 'Ubicación', render: (r) => (r.lat === null || r.lng === null ? 'Sin ubicación'
        : h('a', { href: `https://www.google.com/maps/search/?api=1&query=${Number(r.lat)},${Number(r.lng)}`, target: '_blank', rel: 'noopener' }, 'Ver en mapa')) },
    ],
    fields: [
      { key: 'title', label: 'Título (ej.: Célula Hna. Dalia)', type: 'text', required: true, max: 100, full: true },
      { key: 'host', label: 'Anfitrión (ej.: Hna. Dalia)', type: 'text', required: true, max: 80 },
      { key: 'meeting', label: 'Día y hora de reunión (opcional)', type: 'text', max: 80, placeholder: 'Jueves · 7:00 PM' },
      { key: 'description', label: 'Descripción', type: 'textarea', max: 1200, full: true, help: 'Qué hacen, a quién está dirigida, referencias del barrio…' },
      { key: 'image', label: 'Foto de la célula', type: 'image', folder: 'celulas', full: true },
      { key: 'geo', label: 'Ubicación del hogar', type: 'geo', latKey: 'lat', lngKey: 'lng', full: true,
        help: 'Lo más exacto: estando en la casa, toca «Usar mi ubicación actual» desde el teléfono.' },
      { key: 'position', label: 'Orden de aparición', type: 'number', min: 0, max: 999 },
      published,
    ],
  },
  {
    path: 'eventos', table: 'events', title: 'Eventos', singular: 'evento', icon: 'calendar',
    description: 'Los eventos publicados aparecen automáticamente en el calendario y en «Próximos eventos».',
    idType: 'uuid',
    order: [{ column: 'date', ascending: false }],
    search: ['title', 'location'],
    defaults: { published: true },
    hasPublish: true,
    columns: [
      { key: 'image', label: '', render: (r) => coverThumb(r) },
      { key: 'title', label: 'Evento' },
      { key: 'date', label: 'Fecha', render: (r) => `${fmtDate(r.date)}${r.time ? ' · ' + fmtTime(r.time) : ''}` },
      { key: 'location', label: 'Lugar', render: (r) => r.location || '—' },
      { key: 'media', label: 'Galería', render: (r) => mediaCount(r) },
    ],
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, max: 120, full: true },
      { key: 'date', label: 'Fecha', type: 'date', required: true },
      { key: 'time', label: 'Hora', type: 'time' },
      { key: 'location', label: 'Lugar', type: 'text', max: 160, full: true, placeholder: 'Templo La Cosecha' },
      { key: 'description', label: 'Descripción', type: 'textarea', max: 2000, full: true },
      { key: 'media', label: 'Fotos y videos', type: 'gallery', folder: 'eventos', full: true, youtube: true,
        help: 'Agrega varias fotos (JPG, PNG, WebP), videos MP4 de hasta 50 MB o enlaces de YouTube. Para videos largos usa YouTube. Marca con «Usar de portada» lo que se verá en la tarjeta.' },
      published,
    ],
  },
  {
    path: 'anuncios', table: 'announcements', title: 'Anuncios', singular: 'anuncio', icon: 'megaphone',
    description: 'Comunicados institucionales. Los destacados aparecen primero.',
    idType: 'uuid',
    order: [{ column: 'date', ascending: false }],
    search: ['title', 'body'],
    defaults: { featured: false, published: false },
    hasPublish: true,
    columns: [
      { key: 'image', label: '', render: (r) => coverThumb(r) },
      { key: 'title', label: 'Anuncio', render: (r) => h('span', null, r.title, r.featured ? h('span', { class: 'tag tag--gold' }, 'Destacado') : null) },
      { key: 'date', label: 'Fecha', render: (r) => fmtDate(r.date) },
      { key: 'media', label: 'Galería', render: (r) => mediaCount(r) },
    ],
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, max: 120, full: true },
      { key: 'body', label: 'Contenido', type: 'textarea', required: true, max: 2000, full: true },
      { key: 'date', label: 'Fecha de publicación', type: 'date', required: true },
      { key: 'featured', label: 'Destacar', type: 'checkbox' },
      { key: 'media', label: 'Imágenes (opcional)', type: 'gallery', folder: 'anuncios', full: true, photosOnly: true,
        help: 'Puedes elegir varias imágenes a la vez (JPG, PNG, WebP o AVIF). Marca con «Usar de portada» la que se verá primero.' },
      published,
    ],
  },
  {
    path: 'galeria', table: 'gallery', title: 'Galería y multimedia', singular: 'fotografía', icon: 'image',
    description: 'Fotografías de la galería general, destacadas, del Hero o de secciones institucionales.',
    idType: 'uuid',
    order: [{ column: 'created_at', ascending: false }],
    search: ['title', 'description'],
    defaults: { category: 'general', featured: false, published: true },
    hasPublish: true,
    columns: [
      { key: 'image', label: '', render: (r) => thumb(r.image) },
      { key: 'title', label: 'Título' },
      { key: 'category', label: 'Categoría', render: (r) => ({ general: 'Galería general', destacada: 'Destacada', hero: 'Hero (inicio)', institucional: 'Institucional' } as Row)[r.category] ?? r.category },
    ],
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, max: 120, full: true },
      { key: 'description', label: 'Descripción (opcional)', type: 'textarea', max: 400, full: true },
      { key: 'category', label: 'Finalidad', type: 'select', required: true, options: [
        { value: 'general', label: 'Galería general' },
        { value: 'destacada', label: 'Fotografía destacada' },
        { value: 'hero', label: 'Imagen principal (Hero)' },
        { value: 'institucional', label: 'Sección institucional' },
      ], help: 'La imagen «Hero» más reciente se usa como portada del inicio.' },
      { key: 'featured', label: 'Mostrar primero en la galería', type: 'checkbox' },
      { key: 'image', label: 'Fotografía', type: 'image', folder: 'galeria', required: true, full: true },
      published,
    ],
  },
  {
    path: 'predicas', table: 'sermons', title: 'Prédicas', singular: 'prédica', icon: 'play',
    description: 'Videos MP4, enlaces de YouTube o Facebook y audios MP3. Sin archivo ni enlace se muestra como «contenido pendiente».',
    autoCover: { video: 'video_url', cover: 'cover' },
    idType: 'uuid',
    order: [{ column: 'date', ascending: false }],
    search: ['title', 'preacher'],
    defaults: { published: false },
    hasPublish: true,
    columns: [
      { key: 'cover', label: '', render: (r) => thumb(r.cover) },
      { key: 'title', label: 'Prédica' },
      { key: 'date', label: 'Fecha', render: (r) => fmtDate(r.date) },
      { key: 'video_url', label: 'Medio', render: (r) => [r.video_url && 'MP4', r.youtube_url && 'YouTube', r.facebook_url && 'Facebook', r.audio_url && 'MP3'].filter(Boolean).join(' · ') || h('span', { class: 'tag' }, 'Pendiente') },
    ],
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, max: 160, full: true },
      { key: 'date', label: 'Fecha de publicación', type: 'date', required: true },
      { key: 'preacher', label: 'Predicador', type: 'text', max: 80 },
      { key: 'description', label: 'Descripción', type: 'textarea', max: 1500, full: true },
      { key: 'youtube_url', label: 'Enlace de YouTube', type: 'youtube', max: 500, full: true, placeholder: 'https://www.youtube.com/watch?v=…',
        help: 'Sirven los enlaces de «Compartir», youtu.be, Shorts y transmisiones en vivo. El video debe ser Público o No listado y permitir insertarlo.' },
      { key: 'facebook_url', label: 'Enlace de Facebook', type: 'facebook', max: 500, full: true, placeholder: 'https://www.facebook.com/…/videos/…',
        help: 'Pega el enlace del video (también sirven los de «Compartir»); se convierte solo al formato del reproductor. El video debe ser Público en Facebook.' },
      { key: 'video_url', label: 'Archivo de video MP4 (máx. 50 MB)', type: 'video', folder: 'predicas', full: true },
      { key: 'audio_url', label: 'Archivo de audio MP3 (máx. 50 MB)', type: 'audio', folder: 'predicas', full: true,
        help: 'Se puede escuchar aunque también haya video. Una hora a 64 kbps ocupa unos 29 MB.' },
      { key: 'cover', label: 'Imagen de portada (opcional)', type: 'image', folder: 'predicas', full: true,
        help: 'Con video MP4 se genera sola a partir del video; con YouTube se usa la miniatura del video. Facebook no permite obtener su portada: si no subes una, el sitio muestra una portada con el título de la prédica.' },
      published,
    ],
  },
];
