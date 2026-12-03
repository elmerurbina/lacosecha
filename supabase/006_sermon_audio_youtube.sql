-- =====================================================================
-- 006 · Prédicas en audio (MP3) y en YouTube
-- Ejecutar después de 005. Se puede ejecutar varias veces.
-- =====================================================================

alter table public.sermons add column if not exists audio_url text;
alter table public.sermons add column if not exists youtube_url text;

alter table public.sermons drop constraint if exists sermons_youtube_url_check;
alter table public.sermons add constraint sermons_youtube_url_check
  check (youtube_url is null or (char_length(youtube_url) <= 500
    and youtube_url ~ '^https://((www\.|m\.|music\.)?youtube\.com|youtu\.be)/'));

alter table public.sermons drop constraint if exists sermons_audio_url_check;
alter table public.sermons add constraint sermons_audio_url_check
  check (audio_url is null or (char_length(audio_url) <= 500 and audio_url ~ '^https://'));

-- Bucket de medios: se agrega MP3 (mismo límite de 50 MB).
update storage.buckets
   set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'audio/mpeg']
 where id = 'media';

drop policy if exists "media: admins suben" on storage.objects;
create policy "media: admins suben" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin()
              and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp', 'avif', 'mp4', 'mp3'));
