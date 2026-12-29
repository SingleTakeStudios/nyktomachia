// End-to-end: a bot plays every mission, each in its own page, three at a time.  Usage: node run.mjs [missionIndex | a missionIndex ...]   0-13 are the island, a0-a5 Athens, t0-t5 Thessaloniki
import { launch } from './browser.mjs';
import { readFileSync } from 'node:fs';
const want = process.argv.slice(2), jobs = (want.length ? want : [...Array.from({ length: 14 }, (_, i) => `${i}`), 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 't0', 't1', 't2', 't3', 't4', 't5']), src = readFileSync(new URL('./bot.js', import.meta.url), 'utf8'), b = await launch(), name = m => (/[at]/.test(m) ? `${m[0]}${+m.slice(1) + 1}` : `m${+m + 1}`); let bad = 0;
const worker = async () => {
  for (let m = jobs.shift(); m !== undefined; m = jobs.shift()) {
    const { page, errors, close } = await b.player(m[0] === 'a' ? '/?region=athens' : m[0] === 't' ? '/?region=thessaloniki' : '/', { viewport: { width: 320, height: 180 }, settings: { quality: 'low' } });
    try { await page.waitForSelector('#s-main.on', { timeout: 45000 }); await page.evaluate(src); const r = await Promise.race([page.evaluate(i => window.bot(i), Number(m.replace(/[at]/, '')) + ({ a: 14, t: 20 }[m[0]] ?? 0)), new Promise((_, n) => setTimeout(() => n(new Error('bot timed out after 75 s')), 75000))]); const ok = r.done && !r.bad && !errors.length; if (!ok) bad++;
      console.log(`${ok ? 'PASS' : 'FAIL'} ${name(m)}  sim ${r.sim}s  wall ${(r.wall / 1000).toFixed(1)}s  retries ${r.fails}  lowest health ${r.minHp}  cash $${r.cash}`); if (!ok || r.fails) console.log('   ' + r.log.slice(process.env.LOG ? 0 : -9).join('\n   ')); } catch (e) { bad++; console.log(`FAIL ${name(m)} ${String(e).slice(0, 500)}`); }
    if (errors.length) console.log([...new Set(errors)].slice(0, 3).join('\n')); await close();
  }
};
await Promise.all([worker(), worker(), worker()]); await b.close(); process.exit(bad ? 1 : 0);
