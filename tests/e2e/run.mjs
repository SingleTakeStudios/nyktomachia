// End-to-end: a bot plays all nine missions, each in its own page, three at a time.  Usage: node run.mjs [missionIndex ...]
import { launch } from './browser.mjs';
import { readFileSync } from 'node:fs';
const want = process.argv.slice(2).map(Number), jobs = (want.length ? want : [0, 1, 2, 3, 4, 5, 6, 7, 8]), src = readFileSync(new URL('./bot.js', import.meta.url), 'utf8'), b = await launch(); let bad = 0;
const worker = async () => {
  for (let m = jobs.shift(); m !== undefined; m = jobs.shift()) {
    const { page, errors, close } = await b.player('/', { viewport: { width: 320, height: 180 }, settings: { quality: 'low' } });
    try { await page.waitForSelector('#s-main.on', { timeout: 45000 }); await page.evaluate(src); const r = await Promise.race([page.evaluate(i => window.bot(i), m), new Promise((_, n) => setTimeout(() => n(new Error('bot timed out after 75 s')), 75000))]); const ok = r.done && !r.bad && !errors.length; if (!ok) bad++;
      console.log(`${ok ? 'PASS' : 'FAIL'} m${m + 1}  sim ${r.sim}s  wall ${(r.wall / 1000).toFixed(1)}s  retries ${r.fails}  lowest health ${r.minHp}  cash $${r.cash}`); if (!ok || r.fails) console.log('   ' + r.log.slice(-9).join('\n   ')); } catch (e) { bad++; console.log(`FAIL m${m + 1} ${String(e).slice(0, 500)}`); }
    if (errors.length) console.log([...new Set(errors)].slice(0, 3).join('\n')); await close();
  }
};
await Promise.all([worker(), worker(), worker()]); await b.close(); process.exit(bad ? 1 : 0);
