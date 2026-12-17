-- =====================================================================
-- 010 · Salmo del día: reprogramar vuelve a enviar + envío puntual
-- Ejecutar después de 008. Se puede ejecutar varias veces.
--
-- Corrige: al cambiar la fecha u hora de un salmo que YA se había enviado,
-- conservaba la marca «enviado» y el envío automático lo ignoraba (solo
-- funcionaba la campana). Además revisa cada minuto, no cada 10.
-- =====================================================================

-- Se vuelve a programar si cambia la fecha, o si la hora nueva aún no llega.
-- Corregir el texto, o poner una hora que ya pasó el mismo día, no lo reenvía.
create or replace function public.reset_psalm_notification() returns trigger
language plpgsql as $$
begin
  if old.notified_at is not null
     and new.notified_at is not distinct from old.notified_at
     and (new.date is distinct from old.date
          or (new.send_time is distinct from old.send_time
              and new.date + new.send_time > now() at time zone 'America/Managua')) then
    new.notified_at := null;
    new.notified_count := null;
  end if;
  return new;
end $$;

drop trigger if exists daily_psalms_reschedule on public.daily_psalms;
create trigger daily_psalms_reschedule before update on public.daily_psalms
  for each row execute function public.reset_psalm_notification();

-- Cada minuto (reemplaza la tarea de cada 10 minutos).
select cron.schedule('salmo-del-dia', '* * * * *', $$ select public.send_due_psalms() $$);

-- Comprobar: debe salir * * * * * y active = true.
select jobname, schedule, active from cron.job where jobname = 'salmo-del-dia';
