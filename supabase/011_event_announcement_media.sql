-- =====================================================================
-- 011 · Eventos y anuncios: varias imágenes; eventos también con videos
-- Ejecutar después de 010 y ANTES de publicar el panel nuevo (el panel
-- guarda en estas columnas). Se puede ejecutar varias veces.
-- =====================================================================

-- media: lista ordenada [{ "url": "...", "type": "image" | "video" | "youtube" }]
--        "video" = archivo MP4 subido · "youtube" = enlace que se reproduce embebido.
-- cover: URL del elemento que se usa como portada de la tarjeta.
-- image: se mantiene como foto de portada para las versiones anteriores de la app.
do $$
declare t text;
begin
  foreach t in array array['events', 'announcements'] loop
    execute format('alter table public.%I add column if not exists media jsonb not null default ''[]''::jsonb', t);
    execute format('alter table public.%I add column if not exists cover text', t);

    execute format('alter table public.%I drop constraint if exists %I', t, t || '_media_shape');
    execute format('alter table public.%I add constraint %I check (jsonb_typeof(media) = ''array'' and jsonb_array_length(media) <= 30)', t, t || '_media_shape');
    execute format('alter table public.%I drop constraint if exists %I', t, t || '_cover_len');
    execute format('alter table public.%I add constraint %I check (cover is null or char_length(cover) <= 500)', t, t || '_cover_len');

    -- Lo que ya tenía imagen pasa a tenerla en su galería y como portada.
    execute format($q$
      update public.%I
         set media = jsonb_build_array(jsonb_build_object('url', image, 'type', 'image')),
             cover = coalesce(cover, image)
       where image is not null and image <> '' and media = '[]'::jsonb$q$, t);
  end loop;
end $$;

-- Que la API reconozca las columnas nuevas de inmediato.
notify pgrst, 'reload schema';

-- Comprobar: deben salir 4 filas (cover y media de cada tabla).
select table_name, column_name from information_schema.columns
 where table_schema = 'public' and table_name in ('events', 'announcements') and column_name in ('media', 'cover')
 order by 1, 2;
