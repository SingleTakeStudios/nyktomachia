// Records the shots in shots.js frame by frame.  Usage: node tools/trailer/capture.mjs <outDir> [--draft] [shot ...]
// The real run records only what edit.mjs uses and skips shots that are already there; delete a clip to record it again. WORKERS=3 sets how many pages record at once.
// Writes <shot>.mp4 (picture only) and <shot>.json (every sound the game asked for, with its time). --draft: small, 4 frames a second, as a contact sheet.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NEED } from './edit.mjs';
import { launch } from '../../tests/e2e/browser.mjs';
const args = process.argv.slice(2), draft = args.includes('--draft'), [out, ...only] = args.filter(a => a !== '--draft'); mkdirSync(out, { recursive: true });
const here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), W = draft ? 640 : 1920, H = draft ? 360 : 1080, FPS = 60, clips = {}, dir = fileURLToPath(new URL('../../public/audio/voice/', import.meta.url));
for (const f of readdirSync(dir)) if (f.endsWith('.mp3')) clips[f.slice(0, -4)] = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dir + f]);
const b = await launch(), names = Object.keys(new Function(`${here('./shots.js')};return SHOTS`)()), jobs = names.filter(n => !only.length || only.some(o => n === o || (o.endsWith('*') && n.startsWith(o.slice(0, -1))))).filter(n => draft || (NEED[n] && !existsSync(`${out}/${n}.json`))).sort((x, y) => (NEED[y] ?? 0) - (NEED[x] ?? 0));
const player = async () => {
  const ctx = await b.player('/licenses.txt', { viewport: { width: W, height: H } }), { page, errors } = ctx; await page.addInitScript(here('./rig.js')); await page.addInitScript(() => localStorage.setItem('nyktomachia.settings', JSON.stringify({ quality: 'high', language: 'en', subtitles: false, difficulty: 'normal' })));
  await page.goto(page.url().replace('/licenses.txt', '/')); await page.waitForSelector('#s-main.on', { timeout: 90000 }); await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '.clean #hud,.clean #subs,.clean #card,.clean #skip,.clean .screen{visibility:hidden!important;opacity:0!important} #subs,#card,#skip,#banner,#hint{display:none!important} body::before,body::after{display:none!important}' });
  await page.evaluate(c => { rig.clips = c; rig.take(); }, clips); await page.evaluate(here('./shots.js') + ';window.SHOTS=SHOTS'); return { page, errors, cdp: await page.context().newCDPSession(page), close: ctx.close };
};
const worker = async () => { let p = await player();
  for (let n = jobs.shift(); n; n = jobs.shift()) { const t0 = Date.now(); try {
    const { s, warm = 0.6 } = await p.page.evaluate(n => { const S = SHOTS[n]; document.body.classList.toggle('clean', !S.hud); rig.begin(S.seed ?? 11); S.go(__game, __input, kit); return { s: S.s, warm: S.warm }; }, n).then(r => (draft ? r : { ...r, s: Math.min(NEED[n], n === 'menu' ? 99 : r.s) }));
    for (let k = 0; k < Math.round(warm * FPS); k++) await p.page.evaluate(() => rig.step(1 / 60)); // settles before the camera rolls
    await p.page.evaluate(n => { rig.log = { sfx: [], voice: [], engine: [] }; rig.t = 0; SHOTS[n].roll?.(__game, __input, kit); }, n);
    const every = draft ? 15 : 1, ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS / every), '-i', '-', ...(draft ? ['-vf', 'scale=384:-1,tile=5x6:padding=4', '-frames:v', '1', `${out}/${n}.jpg`] : ['-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-r', '60', `${out}/${n}.mp4`])], { stdio: ['pipe', 'inherit', 'inherit'] }), done = new Promise(r => ff.on('close', r)); let open = true; void done.then(() => { open = false; }); ff.stdin.on('error', () => { open = false; });
    for (let k = 0; k < Math.round(Math.min(s, draft ? 7.5 : 99) * FPS) && open; k++) { await p.page.evaluate(() => rig.step(1 / 60)); if (k % every) continue; const { data } = await p.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true }); if (!ff.stdin.write(Buffer.from(data, 'base64'))) await Promise.race([new Promise(r => ff.stdin.once('drain', r)), done]); }
    ff.stdin.end(); await done; writeFileSync(`${out}/${n}.json`, JSON.stringify(await p.page.evaluate(() => rig.log)));
    console.log(`${n}  ${s}s  in ${((Date.now() - t0) / 1000).toFixed(0)}s  voices ${JSON.stringify(await p.page.evaluate(() => rig.log.voice))}`);
  } catch (e) { console.log('FAIL', n, String(e).slice(0, 600)); await p.close().catch(() => {}); p = await player(); }
    if (p.errors.length) { console.log('  page:', [...new Set(p.errors)].slice(0, 2).join('\n').slice(0, 700)); p.errors.length = 0; } }
  await p.close(); };
await Promise.all(Array.from({ length: Math.min(jobs.length, +(process.env.WORKERS ?? 2)) }, worker)); await b.close(); process.exit(0);
