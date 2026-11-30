// Draws the app icons and iOS splash screens with ABC Areal Medium, the
// typeface of the app (assets/fonts/ABCAreal-Medium.ttf). Letters are
// converted to vector outlines (opentype.js) and rasterised (sharp), so the
// PNGs are pixel-exact.
//
//   npm run icons
//
// It refuses to run with any other font: no substitutes.
import fs from 'fs';
import path from 'path';
import opentype from 'opentype.js';
import sharp from 'sharp';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const fontPath = process.env.FONT_PATH || path.join(HERE, '..', 'assets', 'fonts', 'ABCAreal-Medium.ttf');
if (!fs.existsSync(fontPath)) { console.error(`Font not found: ${fontPath}`); process.exit(1); }
const font = opentype.loadSync(fontPath);
const family = font.names.preferredFamily?.en || font.names.fontFamily?.en || '';
if (!/^ABC Areal/i.test(family)) {
  console.error(`${fontPath} is "${family}", not ABC Areal. Refusing to draw icons with a substitute font.`);
  process.exit(1);
}
console.log(`Using ${family} — ${fontPath}`);

const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'public');

/** SVG path for `text`, horizontally centred on cx, with its cap height centred on cy. */
function textPath(text, size, cx, cy) {
  const width = font.getAdvanceWidth(text, size);
  const cap = (font.tables.os2.sCapHeight || font.unitsPerEm * 0.716) / font.unitsPerEm * size;
  return font.getPath(text, cx - width / 2, cy + cap / 2, size).toPathData(2);
}

/** Icon: white, the word "Directory" — no pictogram. */
function iconSvg(size, inset = 0.14) {
  const avail = size * (1 - 2 * inset);
  const fsz = avail / (font.getAdvanceWidth('Directory', 1));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="#fff"/>
    <path d="${textPath('Directory', fsz, size / 2, size / 2)}" fill="#000"/>
  </svg>`;
}

/** Splash: white, "Directory", centred. */
function splashSvg(w, h) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <rect width="${w}" height="${h}" fill="#fff"/>
    <path d="${textPath('Directory', w * 0.06, w / 2, h / 2)}" fill="#000"/>
  </svg>`;
}

/** Favicon: the word is unreadable at 16 px, so it uses its initial. */
function faviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#fff"/><path d="${textPath('D', 22, 16, 16)}" fill="#000"/></svg>\n`;
}

const png = (svg, file) => sharp(Buffer.from(svg)).png().toFile(path.join(OUT, file));

fs.mkdirSync(path.join(OUT, 'icons'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'splash'), { recursive: true });
await png(iconSvg(192), 'icons/icon-192.png');
await png(iconSvg(512), 'icons/icon-512.png');
await png(iconSvg(512, 0.22), 'icons/icon-maskable-512.png');
await png(iconSvg(180), 'icons/apple-touch-icon.png');
await sharp(Buffer.from(faviconSvg())).resize(32, 32).png().toFile(path.join(OUT, 'icons/favicon-32.png'));
fs.writeFileSync(path.join(OUT, 'favicon.svg'), faviconSvg());

const SPLASH = [[1320, 2868], [1206, 2622], [1290, 2796], [1179, 2556], [1284, 2778], [1170, 2532], [1125, 2436], [1242, 2688], [828, 1792], [750, 1334]];
for (const [w, h] of SPLASH) await png(splashSvg(w, h), `splash/splash-${w}x${h}.png`);
console.log(`Icons, favicon and 10 iOS splash screens written to public/ in ${family}.`);
