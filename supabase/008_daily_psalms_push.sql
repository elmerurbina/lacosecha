-- =====================================================================
-- 008 · Salmo del día + notificaciones push de la app Android
-- Ejecutar después de 007. Se puede ejecutar varias veces.
--
-- Cómo funciona:
--   1. El panel guarda el salmo (referencia, texto, reflexión, fecha y hora de envío).
--   2. La app registra el «token» de notificaciones del teléfono con register_push_device()
--      (solo si la persona activa las notificaciones). Nadie puede leer los tokens.
--   3. Cada 10 minutos pg_cron ejecuta send_due_psalms(): si hay un salmo publicado para HOY
--      (hora de Nicaragua) cuya hora de envío ya pasó y aún no se envió, lo manda con el
--      servicio de notificaciones de Expo (que entrega por Firebase Cloud Messaging).
--   4. Los teléfonos que desinstalaron la app («DeviceNotRegistered») se borran solos.
-- No se usa ninguna clave secreta: el envío sale desde la base de datos con pg_net.
-- =====================================================================

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- ---------- Salmos ----------
create table if not exists public.daily_psalms (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  reference text not null check (char_length(reference) between 3 and 80),
  text text not null check (char_length(text) between 10 and 3000),
  reflection text not null check (char_length(reflection) between 10 and 4000),
  send_time time not null default '06:00',
  notify boolean not null default true,
  published boolean not null default true,
  notified_at timestamptz,
  notified_count int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.daily_psalms enable row level security;

-- Hoy en Nicaragua (la base de datos trabaja en UTC).
create or replace function public.managua_today() returns date
language sql stable as $$ select (now() at time zone 'America/Managua')::date $$;

drop policy if exists "psalms: lectura publica" on public.daily_psalms;
drop policy if exists "psalms: admins escriben" on public.daily_psalms;
-- El público solo ve los salmos publicados de hoy o de días anteriores (nunca los programados).
create policy "psalms: lectura publica" on public.daily_psalms for select
  using ((published and date <= public.managua_today()) or public.is_admin());
create policy "psalms: admins escriben" on public.daily_psalms for all
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists daily_psalms_touch on public.daily_psalms;
create trigger daily_psalms_touch before update on public.daily_psalms
  for each row execute function public.touch_updated_at();

-- ---------- Teléfonos con notificaciones activadas ----------
-- Solo el token de Expo (no identifica a la persona). Sin políticas: nadie lo lee por la API.
create table if not exists public.push_devices (
  token text primary key check (char_length(token) <= 200 and token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$'),
  platform text not null default 'android' check (platform in ('android', 'ios')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
alter table public.push_devices enable row level security;

-- Lotes enviados (para borrar los tokens que Expo rechaza). Sin políticas.
create table if not exists public.push_batches (
  request_id bigint primary key,
  psalm_id uuid references public.daily_psalms (id) on delete set null,
  tokens text[] not null,
  created_at timestamptz not null default now()
);
alter table public.push_batches enable row level security;

-- La app registra (o renueva) su token. Llamable con la clave pública.
create or replace function public.register_push_device(p_token text, p_platform text default 'android')
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_token is null or char_length(p_token) > 200 or p_token !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$' then
    raise exception 'token inválido' using errcode = '22023';
  end if;
  if p_platform not in ('android', 'ios') then raise exception 'plataforma inválida' using errcode = '22023'; end if;
  insert into public.push_devices (token, platform) values (p_token, p_platform)
  on conflict (token) do update set last_seen_at = now(), platform = excluded.platform;
end $$;

-- La app borra su token al desactivar las notificaciones.
create or replace function public.unregister_push_device(p_token text)
returns void language sql security definer set search_path = public as $$
  delete from public.push_devices where token = p_token;
$$;

revoke all on function public.register_push_device(text, text) from public;
revoke all on function public.unregister_push_device(text) from public;
grant execute on function public.register_push_device(text, text) to anon, authenticated;
grant execute on function public.unregister_push_device(text) to anon, authenticated;

-- ---------- Envío ----------
-- Texto corto para la notificación: «Salmo 23:1 — El Señor es mi pastor…».
create or replace function public.psalm_push_body(p public.daily_psalms) returns text
language sql immutable as $$
  select p.reference || ' — ' ||
    case when char_length(p.text) > 150 then rtrim(left(regexp_replace(p.text, '\s+', ' ', 'g'), 147)) || '…'
         else regexp_replace(p.text, '\s+', ' ', 'g') end
$$;

-- Envía un salmo a todos los teléfonos registrados (lotes de 100, límite de Expo).
-- Uso interno: no se puede llamar desde la API pública.
create or replace function public.send_psalm_push(p_id uuid) returns int
language plpgsql security definer set search_path = public as $$
declare
  p public.daily_psalms;
  batch record;
  req bigint;
  total int := 0;
begin
  select * into p from public.daily_psalms where id = p_id;
  if not found then raise exception 'salmo no encontrado' using errcode = 'P0002'; end if;

  for batch in
    select array_agg(token order by token) as toks
    from (select token, (row_number() over (order by token) - 1) / 100 as g from public.push_devices) s
    group by g
  loop
    select net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := (select jsonb_agg(jsonb_build_object(
                  'to', t,
                  'title', 'Salmo del día',
                  'body', public.psalm_push_body(p),
                  'data', jsonb_build_object('url', '/salmo?id=' || p.id),
                  'channelId', 'salmo-del-dia',
                  'priority', 'high',
                  'sound', 'default',
                  'ttl', 86400) order by i)
               from unnest(batch.toks) with ordinality u(t, i)),
      headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb,
      timeout_milliseconds := 15000
    ) into req;
    insert into public.push_batches (request_id, psalm_id, tokens) values (req, p.id, batch.toks)
      on conflict (request_id) do nothing;
    total := total + coalesce(array_length(batch.toks, 1), 0);
  end loop;

  update public.daily_psalms set notified_at = now(), notified_count = total where id = p.id;
  return total;
end $$;

-- Botón «Enviar ahora» del panel.
create or replace function public.admin_send_psalm(p_id uuid) returns int
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not exists (select 1 from public.daily_psalms where id = p_id and published) then
    raise exception 'Publica el salmo antes de enviarlo.' using errcode = '22023';
  end if;
  return public.send_psalm_push(p_id);
end $$;

-- Cuántos teléfonos recibirían la notificación (para el panel).
create or replace function public.admin_push_device_count() returns bigint
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return (select count(*) from public.push_devices);
end $$;

-- Borra los tokens que Expo rechazó (app desinstalada) y limpia registros viejos.
create or replace function public.process_push_responses() returns int
language plpgsql security definer set search_path = public as $$
declare removed int := 0;
begin
  with resp as (
    select b.tokens, r.content
    from public.push_batches b
    join net._http_response r on r.id = b.request_id
    where r.status_code = 200 and r.content like '{%'
  ), bad as (
    select resp.tokens[e.ord::int] as token
    from resp, jsonb_array_elements(coalesce(resp.content::jsonb -> 'data', '[]'::jsonb)) with ordinality e(ticket, ord)
    where e.ticket ->> 'status' = 'error' and e.ticket -> 'details' ->> 'error' = 'DeviceNotRegistered'
  )
  delete from public.push_devices d using bad where d.token = bad.token;
  get diagnostics removed = row_count;

  delete from public.push_batches where created_at < now() - interval '2 days';
  -- Un teléfono que no abre la app en 6 meses deja de recibir notificaciones.
  delete from public.push_devices where last_seen_at < now() - interval '180 days';
  return removed;
exception when others then
  -- Una respuesta inesperada nunca debe detener el envío programado.
  raise warning 'process_push_responses: %', sqlerrm;
  return 0;
end $$;

-- Tarea programada: envía los salmos de hoy cuya hora ya llegó.
create or replace function public.send_due_psalms() returns int
language plpgsql security definer set search_path = public as $$
declare
  p record;
  sent int := 0;
  local_now timestamp := now() at time zone 'America/Managua';
begin
  perform public.process_push_responses();
  for p in
    select id from public.daily_psalms
    where published and notify and notified_at is null
      and date = local_now::date and send_time <= local_now::time
    order by date
  loop
    perform public.send_psalm_push(p.id);
    sent := sent + 1;
  end loop;
  return sent;
end $$;

revoke all on function public.send_psalm_push(uuid) from public, anon, authenticated;
revoke all on function public.send_due_psalms() from public, anon, authenticated;
revoke all on function public.process_push_responses() from public, anon, authenticated;
revoke all on function public.psalm_push_body(public.daily_psalms) from public, anon;
revoke all on function public.admin_send_psalm(uuid) from public, anon;
revoke all on function public.admin_push_device_count() from public, anon;
grant execute on function public.admin_send_psalm(uuid) to authenticated;
grant execute on function public.admin_push_device_count() to authenticated;

-- Cada 10 minutos (si ya existe la tarea con este nombre, se actualiza).
select cron.schedule('salmo-del-dia', '*/10 * * * *', $$ select public.send_due_psalms() $$);
