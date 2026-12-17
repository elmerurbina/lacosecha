-- =====================================================================
-- 009 · Nuevo correo de contacto (17 de diciembre de 2026)
-- Correo: mackferson203@gmail.com (Mackferson Sequeira)
-- Se ejecuta DESPUÉS de 007 (que pone el correo anterior). Se puede
-- ejecutar varias veces. También se puede hacer desde el panel:
-- Contenido del sitio → Contacto y ubicación.
-- =====================================================================
update public.site_settings
   set data = data || jsonb_build_object(
         'email', 'mackferson203@gmail.com',
         'emailContact', 'Mackferson Sequeira')
 where id = 1;

-- Comprobar: debe mostrar el correo nuevo.
select data->>'email' as email, data->>'emailContact' as responde from public.site_settings where id = 1;
