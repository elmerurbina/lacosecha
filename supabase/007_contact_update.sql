-- =====================================================================
-- 007 · Nuevos datos de contacto (diciembre de 2026)
-- Teléfono y WhatsApp: +505 5789 3565 (Mackferson Sequeira)
-- Correo: amor.fe.y.familia@gmail.com (Fátima González)
-- Se puede ejecutar varias veces. También se puede hacer desde el panel:
-- Contenido del sitio → Contacto y ubicación.
-- =====================================================================
update public.site_settings
   set data = data || jsonb_build_object(
         'phone', '+505 5789 3565',
         'phoneContact', 'Mackferson Sequeira',
         'whatsapp', '50557893565',
         'email', 'amor.fe.y.familia@gmail.com',
         'emailContact', 'Fátima González')
 where id = 1;
