// Prueba la migración 011 (galería de eventos y anuncios) en PostgreSQL embebido. No toca la base real.
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
import assert from 'assert/strict';

const db = new PGlite();
const schema = fs.readFileSync(new URL('../001_schema.sql', import.meta.url), 'utf8');
for (const t of ['events', 'announcements']) {
  await db.exec(schema.match(new RegExp(`create table if not exists public\\.${t} \\([\\s\\S]*?\\n\\);`))[0]);
}
await db.exec(`
  insert into public.events (title, date, image) values ('Con foto', '2026-12-31', 'https://x/a.webp'), ('Sin foto', '2026-12-31', null);
  insert into public.announcements (title, body, image) values ('Aviso', 'Texto', 'https://x/b.webp');`);

const sql = fs.readFileSync(new URL('../011_event_announcement_media.sql', import.meta.url), 'utf8');
await db.exec(sql);
const q = async (s, p) => (await db.query(s, p)).rows;

const [foto, sin] = await q(`select media, cover from public.events order by title`);
assert.deepEqual(foto, { media: [{ url: 'https://x/a.webp', type: 'image' }], cover: 'https://x/a.webp' });
assert.deepEqual(sin, { media: [], cover: null });
assert.equal((await q(`select cover from public.announcements`))[0].cover, 'https://x/b.webp');

// Repetirla no pisa lo que ya se editó en el panel.
const media = [{ url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', type: 'youtube' }, { url: 'https://x/a.webp', type: 'image' }];
await q(`update public.events set media = $1, cover = $2 where title = 'Con foto'`, [JSON.stringify(media), media[0].url]);
await db.exec(sql);
assert.deepEqual((await q(`select media, cover from public.events where title = 'Con foto'`))[0], { media, cover: media[0].url });

await assert.rejects(q(`update public.events set media = '{}'`), /events_media_shape/);
await assert.rejects(q(`update public.announcements set media = $1`, [JSON.stringify(Array(31).fill(media[0]))]), /announcements_media_shape/);
await assert.rejects(q(`update public.events set cover = $1`, ['x'.repeat(501)]), /events_cover_len/);
console.log('011 · galería de eventos y anuncios ✓');
process.exit(0);
