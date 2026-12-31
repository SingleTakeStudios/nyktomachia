import {open} from './browser.mjs';
import {mkdirSync} from 'node:fs';
const out = process.argv[2] ?? 'tests/e2e/shots';
mkdirSync(out, {recursive: true});
const {page, errors, close} = await open('/dev-world.html', {
  width: 960,
  height: 540,
});
try {
  await page.waitForFunction(() => window.ready, null, {timeout: 40000});
  const V = {
    street: [306, 2.2, 2560, 330, 8, 2300, 9.5],
    skyline: [420, 60, 3350, 300, 40, 2500, 17.9],
    beach: [-3085, 3, 2060, -3040, 4, 1700, 10],
    country: [1180, 4, 735, 700, 10, 1200, 8],
    mountain: [-1130, 9, 470, -650, 250, -1000, 16],
    night: [150, 3, 2500, 500, 14, 2505, 21.5],
    invaded: [-250, 5, 2425, -300, 6, 2350, 18.4, 1],
    air: [2600, 350, 2600, 0, 0, 0, 11],
  };
  for (const [n, v] of Object.entries(V)) {
    const r = await page.evaluate(a => window.view(...a), v);
    console.log(n, r.ms.toFixed(1) + 'ms', r.calls);
    await page.screenshot({path: `${out}/w_${n}.png`});
  }
} catch (e) {
  console.log(String(e).slice(0, 300));
}
console.log([...new Set(errors)].slice(0, 5).join('\n---\n'));
await close();
process.exit(0);
