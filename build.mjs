// Builds the app into docs/, the folder GitHub Pages serves.
import { build } from 'esbuild';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const config = JSON.parse(await readFile('app.config.json', 'utf8'));
const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 10);
const stamped = async file => `${file}?${hash(await readFile(`docs/${file}`))}`;

await build({ entryPoints: ['src/globe.js'], bundle: true, minify: true, charset: 'utf8', outfile: 'docs/app.js' });
await build({ entryPoints: ['src/pwa.js'], minify: true, format: 'iife', outfile: 'docs/pwa.js' });

// Icons. Android may cut an icon to a circle, so "maskable" has extra room around the picture.
await mkdir('docs/icons', { recursive: true });
const art = `art/icon-${config.icon}.png`;
for (const size of [64, 180, 192, 512]) await sharp(art).resize(size).removeAlpha().png().toFile(`docs/icons/icon-${size}.png`);
const edge = await sharp(art).resize(512).blur(60).removeAlpha().toBuffer();
const inner = Math.round(512 * 0.78);
const feather = Buffer.from(`<svg width="${inner}" height="${inner}"><defs><filter id="f"><feGaussianBlur stdDeviation="12"/></filter></defs><rect x="26" y="26" width="${inner - 52}" height="${inner - 52}" rx="60" fill="#fff" filter="url(#f)"/></svg>`);
const small = await sharp(art).resize(inner).ensureAlpha().composite([{ input: feather, blend: 'dest-in' }]).png().toBuffer();
await sharp(edge).composite([{ input: small }]).png().toFile('docs/icons/icon-maskable-512.png');

await writeFile('docs/manifest.webmanifest', JSON.stringify({
  id: './',
  name: config.name,
  short_name: config.shortName,
  description: 'A gift to open: a gingerbread house in a 3D snow globe.',
  start_url: './',
  scope: './',
  display: 'standalone',
  background_color: '#10231b',
  theme_color: '#10231b',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2) + '\n');

const scene = {
  meta: await stamped('scene.json'),
  mesh: await stamped('scene.bin'),
  pictures: await Promise.all([0, 1, 2].map(i => stamped(`picture${i}.jpg`))),
};
const fontFiles = ['great-vibes.woff2', 'cinzel.woff2', 'cormorant-garamond-italic.woff2'];
const [app, pwa, ...fonts] = await Promise.all(['app.js', 'pwa.js', ...fontFiles].map(stamped));
const escapeHtml = text => text.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
let page = (await readFile('src/page.html', 'utf8'))
  .replace('@NAME@', () => escapeHtml(config.shortName))
  .replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(config.name)}</title>`)
  .replace('@SCENE@', () => JSON.stringify(scene))
  .replace('@APP@', app).replace('@PWA@', pwa);
fontFiles.forEach((file, i) => { page = page.replace(file, fonts[i]); });
await writeFile('docs/index.html', page);

const files = ['./', app, pwa, ...fonts, scene.meta, scene.mesh, ...scene.pictures,
  'manifest.webmanifest', 'icons/icon-64.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const contents = await Promise.all(['manifest.webmanifest', 'icons/icon-180.png'].map(f => readFile(`docs/${f}`)));
const worker = await readFile('src/sw.js', 'utf8');
const version = hash(Buffer.concat([Buffer.from(page + worker), ...contents]));
await writeFile('docs/sw.js', worker
  .replace("'@FILES@'", () => JSON.stringify(files, null, 2))
  .replace('@CACHE@', `snow-globe-${version}`));
await writeFile('docs/.nojekyll', '');
console.log('Built', version);
