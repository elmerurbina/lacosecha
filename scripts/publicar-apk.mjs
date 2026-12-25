// Coloca un APK nuevo en el sitio: lo copia a public/descargas/ y actualiza versión, tamaño y huella.
// Uso: npm run apk -- "C:/ruta/al/archivo.apk"   (la versión se toma de mobile/app.json)
import crypto from 'crypto';
import fs from 'fs';

const src = process.argv[2];
if (!src || !fs.existsSync(src)) { console.error('Indica la ruta del APK: npm run apk -- "C:/ruta/archivo.apk"'); process.exit(1); }
const buf = fs.readFileSync(src);
const mb = buf.length / 1024 / 1024;
if (buf.readUInt32LE(0) !== 0x04034b50) { console.error('El archivo no es un APK válido.'); process.exit(1); }
if (mb > 95) { console.error(`El APK pesa ${mb.toFixed(1)} MB: GitHub rechaza archivos de más de 100 MB. Usa el perfil «web» de EAS.`); process.exit(1); }

const root = new URL('../', import.meta.url);
const { version } = JSON.parse(fs.readFileSync(new URL('mobile/app.json', root), 'utf8')).expo;
fs.mkdirSync(new URL('public/descargas/', root), { recursive: true });
fs.writeFileSync(new URL('public/descargas/la-cosecha.apk', root), buf);
const info = {
  version, url: '/descargas/la-cosecha.apk', fileName: `la-cosecha-${version}.apk`,
  sizeMB: Math.round(mb), sha256: crypto.createHash('sha256').update(buf).digest('hex'), minAndroid: '7.0',
};
fs.writeFileSync(new URL('src/data/app-release.json', root), JSON.stringify(info, null, 2) + '\n');
console.log(`Listo: versión ${version}, ${mb.toFixed(1)} MB. Falta publicar el sitio (commit y push).`);
