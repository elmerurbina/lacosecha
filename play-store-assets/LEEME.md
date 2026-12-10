# Recursos para la ficha de Google Play

Play Console → **Crecer → Presencia en la tienda → Ficha principal de la tienda → Recursos gráficos**.
Las capturas son de la app real (versión de producción) en el emulador de Android.

| Campo de Play Console | Carpeta | Tamaño | Qué subir |
|---|---|---|---|
| App icon * | `01-icono/` | 512×512 | `icono-512x512.png` |
| Feature graphic * | `02-grafico-destacado/` | 1024×500 | `grafico-destacado-1024x500.png` |
| Video | — | — | Opcional. Dejar vacío o pegar un video de YouTube público/no listado sin anuncios. |
| Phone screenshots * | `03-capturas-telefono/` | 1080×1920 (9:16) | Las 8 (mín. 2, máx. 8; con 4+ es elegible para promoción) |
| Foldable screenshots | `06-capturas-plegable/` | 1:1, 4:3, 10:16 | Opcional. Las 4 (1:1 abierto, 4:3 abierto, 10:16 cerrado y otra 4:3) |
| 7-inch tablet screenshots * | `04-capturas-tablet-7/` | 1080×1920 (9:16) | Las 8 |
| 10-inch tablet screenshots * | `05-capturas-tablet-10/` | 1440×2560 (9:16) | Las 8 |
| Desktop screenshots | `07-capturas-escritorio/` | 1920×1080 (16:9) | Opcional (Chromebooks). Las 4 |
| Android XR screenshots | `08-capturas-android-xr/` | 1920×1080 (16:9) y 1440×2560 (9:16) | Opcional. Las 8 (mín. 4) |
| Spatial / Non-spatial XR video | — | — | Opcional. Dejar vacío. |

Subir las capturas en el orden del número del archivo (1 = la primera que se ve en la tienda).

## Volver a generar las capturas
Si cambia el diseño o el contenido: compilar la app de producción, instalarla en el emulador y
cambiar el tamaño de pantalla con `adb shell wm size 1080x1920` y `adb shell wm density 420`
(tablet 7": `1080x1920` / `270`; tablet 10": `1440x2560` / `280`), y capturar con
`adb exec-out screencap -p > archivo.png`. Al terminar: `adb shell wm size reset` y `adb shell wm density reset`.
