// Prueba la migración 008 (salmo del día + notificaciones) en PostgreSQL embebido (PGlite),
// con simulaciones de lo que Supabase trae (auth.uid, pg_net, pg_cron). No toca la base real.
// Uso: npm run test:sql
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
import assert from 'assert/strict';

const db = new PGlite();
const sql = fs.readFileSync(new URL('../008_daily_psalms_push.sql', import.meta.url), 'utf8').replace(/create extension[^;]+;/g, '');

await db.exec(`
create role anon; create role authenticated;
create schema auth;
create table auth.cur (uid uuid);
insert into auth.cur values (null);
create function auth.uid() returns uuid language sql stable as $$ select uid from auth.cur $$;
create table public.admins (user_id uuid primary key);
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid()); $$;
create schema net;
create table net._http_response (id bigint primary key, status_code int, content text);
create table net.calls (id bigserial primary key, url text, body jsonb, headers jsonb);
create function net.http_post(url text, body jsonb, params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000)
returns bigint language plpgsql as $$ declare i bigint; begin
  insert into net.calls (url, body, headers) values (url, body, headers) returning id into i; return i; end $$;
create schema cron;
create table cron.jobs (name text primary key, sched text, cmd text);
create view cron.job as select name as jobname, sched as schedule, true as active from cron.jobs;
create function cron.schedule(n text, s text, c text) returns bigint language sql as $$
  insert into cron.jobs values (n, s, c) on conflict (name) do update set sched = excluded.sched, cmd = excluded.cmd returning 1::bigint $$;
`);

await db.exec(sql);
await db.exec(sql); // idempotente
const fix = fs.readFileSync(new URL('../010_psalm_reschedule.sql', import.meta.url), 'utf8');
await db.exec(fix);
await db.exec(fix);
console.log('migraciones aplicadas 2 veces ✓');

const q = async (s, p) => (await db.query(s, p)).rows;
const tok = (i) => `ExponentPushToken[tok${String(i).padStart(4, '0')}]`;

// Registro de tokens
await q(`select public.register_push_device($1)`, [tok(1)]);
await q(`select public.register_push_device($1)`, [tok(1)]); // repetido = renovar
await assert.rejects(q(`select public.register_push_device('hola')`), /token inválido/);
await assert.rejects(q(`select public.register_push_device($1, 'web')`, [tok(9)]), /plataforma/);
assert.equal((await q(`select count(*)::int n from public.push_devices`))[0].n, 1);
await q(`select public.unregister_push_device($1)`, [tok(1)]);
assert.equal((await q(`select count(*)::int n from public.push_devices`))[0].n, 0);
for (let i = 1; i <= 205; i++) await q(`select public.register_push_device($1)`, [tok(i)]);
console.log('registro de tokens ✓');

// Visibilidad: hoy y pasados publicados; futuros no.
const today = (await q(`select public.managua_today()::text d`))[0].d;
await q(`insert into public.daily_psalms (date, reference, text, reflection, send_time) values
  (public.managua_today(), 'Salmo 23:1-3', 'Jehová es mi pastor; nada me faltará. En lugares de delicados pastos me hará descansar; junto a aguas de reposo me pastoreará. Confortará mi alma; me guiará por sendas de justicia por amor de su nombre.', 'Dios cuida de cada detalle de tu vida.', '00:00'),
  (public.managua_today() + 1, 'Salmo 91:1', 'El que habita al abrigo del Altísimo morará bajo la sombra del Omnipotente.', 'Mañana: refugio.', '00:00'),
  (public.managua_today() - 1, 'Salmo 46:1', 'Dios es nuestro amparo y fortaleza, nuestro pronto auxilio en las tribulaciones.', 'Ayer: amparo.', '00:00')`);
await db.exec(`create role tester; grant usage on schema public to anon; grant select on public.daily_psalms to anon;`);
await db.exec(`set role anon`);
const visible = await q(`select reference from public.daily_psalms order by date`);
await db.exec(`reset role`);
assert.deepEqual(visible.map((r) => r.reference), ['Salmo 46:1', 'Salmo 23:1-3']);
console.log('RLS: el público no ve salmos futuros ✓', today);

// anon no puede leer tokens ni enviar
await db.exec(`grant select on public.push_devices to anon`);
await db.exec(`set role anon`);
assert.equal((await q(`select count(*)::int n from public.push_devices`))[0].n, 0, 'anon no ve tokens');
await assert.rejects(q(`select public.send_due_psalms()`), /permission denied/);
await assert.rejects(q(`select public.send_psalm_push(gen_random_uuid())`), /permission denied/);
await assert.rejects(q(`select public.admin_send_psalm(gen_random_uuid())`), /permission denied/);
await db.exec(`reset role`);
console.log('anon no lee tokens ni envía ✓');

// Envío programado: solo el de hoy, una vez, en lotes de 100
assert.equal((await q(`select public.send_due_psalms() n`))[0].n, 1);
assert.equal((await q(`select public.send_due_psalms() n`))[0].n, 0, 'no se repite');
const calls = await q(`select id, url, body from net.calls order by id`);
assert.equal(calls.length, 3);
assert.deepEqual(calls.map((c) => c.body.length), [100, 100, 5]);
const m = calls[0].body[0];
assert.equal(calls[0].url, 'https://exp.host/--/api/v2/push/send');
assert.equal(m.to, tok(1));
assert.equal(m.title, 'Salmo del día');
assert.equal(m.channelId, 'salmo-del-dia');
assert.match(m.data.url, /^\/salmo\?id=[0-9a-f-]{36}$/);
assert.ok(m.body.startsWith('Salmo 23:1-3 — Jehová es mi pastor'));
assert.ok(m.body.length <= 170 && m.body.endsWith('…'), m.body);
const sent = (await q(`select notified_count, notified_at is not null s from public.daily_psalms where date = public.managua_today()`))[0];
assert.deepEqual(sent, { notified_count: 205, s: true });
console.log('envío programado en 3 lotes (100+100+5) ✓\n  ', m.body);

// Hora de envío futura: no se manda todavía
await q(`update public.daily_psalms set notified_at = null, send_time = '23:59:59' where date = public.managua_today()`);
const nowLocal = (await q(`select (now() at time zone 'America/Managua')::time::text t`))[0].t;
if (nowLocal < '23:59:59') assert.equal((await q(`select public.send_due_psalms() n`))[0].n, 0);
console.log('respeta la hora de envío ✓');

// Respuestas de Expo: DeviceNotRegistered borra el token
const tickets = calls[0].body.map((_, i) => (i === 3 ? { status: 'error', message: 'x', details: { error: 'DeviceNotRegistered' } } : { status: 'ok', id: 'r' + i }));
await q(`insert into net._http_response values ($1, 200, $2), ($3, 500, 'not json')`, [calls[0].id, JSON.stringify({ data: tickets }), calls[1].id]);
assert.equal((await q(`select public.process_push_responses() n`))[0].n, 1);
assert.equal((await q(`select count(*)::int n from public.push_devices where token = $1`, [tok(4)]))[0].n, 0);
assert.equal((await q(`select count(*)::int n from public.push_devices`))[0].n, 204);
console.log('borra tokens de apps desinstaladas ✓');

// Admin: enviar ahora
const uid = '11111111-1111-1111-1111-111111111111';
await q(`insert into public.admins values ($1)`, [uid]);
const pid = (await q(`select id from public.daily_psalms where date = public.managua_today() - 1`))[0].id;
await assert.rejects(q(`select public.admin_send_psalm($1)`, [pid]), /forbidden/);
await q(`update auth.cur set uid = $1`, [uid]);
assert.equal((await q(`select public.admin_send_psalm($1) n`, [pid]))[0].n, 204);
assert.equal((await q(`select public.admin_push_device_count()::int n`))[0].n, 204);
await q(`update public.daily_psalms set published = false where id = $1`, [pid]);
await assert.rejects(q(`select public.admin_send_psalm($1)`, [pid]), /Publica el salmo/);
console.log('admin_send_psalm y conteo ✓');

// 010: reprogramar un salmo ya enviado
const rid = (await q(`insert into public.daily_psalms (date, reference, text, reflection, send_time, notified_at, notified_count)
  values (public.managua_today() - 7, 'Salmo 121:1', 'Alzaré mis ojos a los montes; ¿de dónde vendrá mi socorro?', 'Ayuda de Dios.', '06:00', now(), 1) returning id`))[0].id;
const mark = async () => (await q(`select notified_at is not null s from public.daily_psalms where id = $1`, [rid]))[0].s;
await q(`update public.daily_psalms set reflection = 'Texto corregido.', send_time = '06:00', date = date where id = $1`, [rid]);
assert.equal(await mark(), true, 'editar el texto no reenvía');
await q(`update public.daily_psalms set send_time = '05:00' where id = $1`, [rid]);
assert.equal(await mark(), true, 'una hora ya pasada no reenvía');
await q(`delete from public.daily_psalms where date = public.managua_today()`);
await q(`update public.daily_psalms set date = public.managua_today(), send_time = '00:00' where id = $1`, [rid]);
assert.equal(await mark(), false, 'cambiar la fecha lo vuelve a programar');
assert.equal((await q(`select public.send_due_psalms() n`))[0].n, 1, 'y se envía solo');
assert.equal(await mark(), true);
assert.equal((await q(`select public.send_due_psalms() n`))[0].n, 0, 'una sola vez');
if (nowLocal < '23:59:50') {
  await q(`update public.daily_psalms set send_time = '23:59:59' where id = $1`, [rid]);
  assert.equal(await mark(), false, 'una hora futura lo vuelve a programar');
}
assert.equal((await q(`select sched from cron.jobs where name = 'salmo-del-dia'`))[0].sched, '* * * * *');
console.log('reprogramar un salmo enviado ✓');

// Validaciones de la tabla
await assert.rejects(q(`insert into public.daily_psalms (date, reference, text, reflection) values (public.managua_today(), 'Salmo 1', 'Bienaventurado el varón', 'Reflexión breve')`), /duplicate|unique/);
await assert.rejects(q(`insert into public.daily_psalms (date, reference, text, reflection) values ('2030-01-01', 'S', 'Bienaventurado el varón', 'Reflexión breve')`), /check/);
console.log('restricciones ✓');
console.log('cron:', (await q(`select name, sched from cron.jobs`)));
console.log('\nTODAS LAS PRUEBAS SQL PASARON');
