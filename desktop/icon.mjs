// Draws the app icon out of the symbol in index.html: icon.png, icon.icns (macOS) and icon.ico (Windows). Run it again when the symbol changes. Usage, on a Mac: node icon.mjs
import {chromium} from 'playwright-core';
import {execFileSync} from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const at = f => new URL(f, import.meta.url),
  svg = decodeURIComponent(
    readFileSync(at('../index.html'), 'utf8').match(
      /data:image\/svg\+xml,(<svg.*?<\/svg>)/,
    )[1],
  );
const browser = await chromium.launch({channel: 'chrome'}),
  page = await browser.newPage(),
  draw = async (px, edge = 0) => {
    await page.setViewportSize({width: px, height: px});
    await page.setContent(
      `<style>*{margin:0}svg{display:block;width:${px - 2 * edge}px;margin:${edge}px}</style>${svg}`,
    );
    return page.screenshot({omitBackground: true});
  };
const dir = mkdtempSync(join(tmpdir(), 'icon-')),
  set = join(dir, 'icon.iconset');
mkdirSync(set);
for (const n of [16, 32, 128, 256, 512])
  for (const k of [1, 2])
    writeFileSync(
      join(set, `icon_${n}x${n}${k > 1 ? '@2x' : ''}.png`),
      await draw(n * k, Math.round(n * k * 0.09)),
    ); // Mac icons have a margin
execFileSync('iconutil', [
  '-c',
  'icns',
  set,
  '-o',
  at('icon.icns').pathname.replaceAll('%20', ' '),
]);
writeFileSync(at('icon.png'), await draw(512));
const big = await draw(256),
  head = Buffer.alloc(22);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(1, 4);
head.writeUInt16LE(1, 10);
head.writeUInt16LE(32, 12);
head.writeUInt32LE(big.length, 14);
head.writeUInt32LE(22, 18);
writeFileSync(at('icon.ico'), Buffer.concat([head, big]));
await browser.close();
rmSync(dir, {recursive: true});
