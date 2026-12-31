// Records the shots in shots.js frame by frame.  Usage: node tools/trailer/capture.mjs <outDir> [--draft] [shot ...]
// The real run records only what edit.mjs uses and skips shots that are already there; delete a clip to record it again. WORKERS=3 sets how many pages record at once.
// FILM=story records the second trailer, from the files in story/; there the shots of the first one are called i_<shot>. FILM=next records the third, which may use the shots of both.
// The shots of the teaser in gpu/ are called h_<shot> in the films after it. UHD=1 records in 4K (3840 x 2160); build.mjs then needs UHD=1 too.
// Writes <shot>.mp4 (picture only) and <shot>.json (every sound the game asked for, with its time). --draft: small, 4 frames a second, as a contact sheet.
import {execFileSync, spawn} from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launch} from '../../tests/e2e/browser.mjs';
const film = process.env.FILM ? `./${process.env.FILM}/` : './',
  {NEED, CUTS} = await import(`${film}edit.mjs`),
  {VOICES, SOUND} = await import(`${film}script.mjs`);
const args = process.argv.slice(2),
  draft = args.includes('--draft'),
  [out, ...only] = args.filter(a => a !== '--draft');
mkdirSync(out, {recursive: true});
const here = f => readFileSync(new URL(f, import.meta.url), 'utf8'),
  W = draft ? 640 : 1920,
  H = draft ? 360 : 1080,
  FPS = 60,
  DENSE = process.env.UHD ? 2 : 1,
  clips = {},
  dir = fileURLToPath(new URL('../../public/audio/voice/', import.meta.url));
for (const f of readdirSync(dir))
  if (f.endsWith('.mp3'))
    clips[f.slice(0, -4)] = +execFileSync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'csv=p=0',
      dir + f,
    ]);
const own = f => `(() => {${here(f)};return SHOTS})()`,
  LIST = process.env.FILM
    ? `{ ...Object.fromEntries(Object.entries(${own('./shots.js')}).map(([n, s]) => ['i_' + n, s])), ...${own('./story/shots.js')}, ...${own('./world/shots.js')}, ...${own('./tale/shots.js')}, ...${own('./next/shots.js')}, ...Object.fromEntries(Object.entries(${own('./gpu/shots.js')}).map(([n, s]) => ['h_' + n, s])), ...${own(film + 'shots.js')} }`
    : own('./shots.js');
const b = await launch(),
  SHOTS = new Function(`return ${LIST}`)(),
  names = Object.keys(SHOTS),
  jobs = names
    .filter(
      n =>
        !only.length ||
        only.some(
          o => n === o || (o.endsWith('*') && n.startsWith(o.slice(0, -1))),
        ),
    )
    .filter(n => draft || (NEED[n] && !existsSync(`${out}/${n}.json`)))
    .sort((x, y) => (NEED[y] ?? 0) - (NEED[x] ?? 0));
const player = async (region = 'island') => {
  const ctx = await b.player('/licenses.txt', {
      viewport: {width: W, height: H},
      dense: draft ? 1 : DENSE,
    }),
    {page, errors} = ctx;
  await page.addInitScript(here('./rig.js'));
  await page.addInitScript(() =>
    localStorage.setItem(
      'nyktomachia.settings',
      JSON.stringify({
        quality: 'high',
        language: 'en',
        subtitles: false,
        difficulty: 'normal',
      }),
    ),
  );
  await page.goto(
    page
      .url()
      .replace(
        '/licenses.txt',
        region === 'island' ? '/' : `/?region=${region}`,
      ),
  );
  await page.waitForSelector('#s-main.on', {timeout: 90000});
  await page.waitForTimeout(1500);
  await page.addStyleTag({
    content:
      '.clean #hud,.clean #subs,.clean #card,.clean #skip,.clean .screen{visibility:hidden!important;opacity:0!important} #subs,#card,#skip,#banner,#hint{display:none!important} body::before,body::after{display:none!important}',
  });
  await page.evaluate(c => {
    rig.clips = c;
    rig.take();
  }, clips);
  await page
    .evaluate(async () => {
      const [M, S, R, L, THREE, E, C] = await Promise.all(
        [
          '/src/story/missions.ts',
          '/src/world/strip.ts',
          '/src/story/runner.ts',
          '/src/world/serres/layout.ts',
          '/tools/trailer/lib.js',
          '/src/story/space.ts',
          '/src/world/cities.ts',
        ].map(f => import(f)),
      );
      Object.assign(kit, {
        THREE,
        onEarth: E.onEarth,
        CITIES: C.CITIES.map(c => c[0]),
        FRONTS: C.FRONTS.map(f => f.name),
        practice: M.practice,
        STRIP: S.STRIP,
        horns: R.loudspeakers,
        LAP: L.LAP,
        MEET: Object.fromEntries(
          M.MISSIONS.filter(m => m.start).map(m => [m.id, m.start.at]),
        ),
      });
    })
    .catch(e => console.log(`no city helpers: ${e}`));
  await page.evaluate(`window.SHOTS = ${LIST}; 0`);
  return {
    page,
    errors,
    cdp: await page.context().newCDPSession(page),
    close: ctx.close,
  };
};
/** For every shot, whose mouth opens when and how far: the voices of the film, moved to the time of the clip. */
const loud = file => {
  const take = SOUND.takes?.[file],
    f = take
      ? fileURLToPath(new URL(`./narration/${take}.wav`, import.meta.url))
      : `${dir}${file}.mp3`;
  if (!existsSync(f)) return [];
  const b = execFileSync(
      'ffmpeg',
      ['-v', 'error', '-i', f, '-ac', '1', '-ar', '15360', '-f', 's16le', '-'],
      {maxBuffer: 1e9},
    ),
    x = new Int16Array(
      b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~1)),
    ),
    n = 256;
  return Array.from({length: Math.ceil(x.length / n)}, (_, k) => {
    let e = 0;
    const s = x.subarray(k * n, k * n + n);
    for (const v of s) e += (v / 32768) ** 2;
    return Math.min(1, Math.sqrt(e / s.length) * 7);
  });
};
const said = VOICES.map(v => ({
  at: v.at,
  role: v.file.split('.')[1],
  open: v.file.includes('.') ? loud(v.file) : [],
}));
const mouths = shot =>
  CUTS.filter(c => c.shot === shot).flatMap(c =>
    said
      .filter(
        v =>
          v.open.length &&
          v.at < c.at + c.len &&
          v.at + v.open.length / 60 > c.at,
      )
      .map(v => {
        const from = Math.max(0, Math.round((c.at - v.at) * 60));
        return {
          role: v.role,
          at: c.from + Math.max(0, v.at - c.at),
          open: v.open
            .slice(
              from,
              from + Math.round((c.at + c.len - Math.max(c.at, v.at)) * 60),
            )
            .map(q => +q.toFixed(2)),
        };
      }),
  );
const worker = async () => {
  let p = null,
    open = '';
  /** The next shot, if possible one in the region whose page is open. */
  const next = () => {
    const k = jobs.findIndex(n => (SHOTS[n].region ?? 'island') === open);
    return jobs.splice(Math.max(0, k), 1)[0];
  };
  for (let n = next(); n; n = next()) {
    const t0 = Date.now(),
      region = SHOTS[n].region ?? 'island';
    if (region !== open) {
      await p?.close();
      p = await player((open = region));
    }
    try {
      const {s, warm = 0.6} = await p.page
        .evaluate(n => {
          const S = SHOTS[n];
          document.body.classList.toggle('clean', !S.hud);
          rig.mouths = [];
          rig.begin(S.seed ?? 11);
          S.go(__game, __input, kit);
          return {s: S.s, warm: S.warm};
        }, n)
        .then(r =>
          draft ? r : {...r, s: Math.min(NEED[n], n === 'menu' ? 99 : r.s)},
        );
      if (!draft && n !== 'menu' && s < NEED[n] - 0.11)
        console.log(
          `${n} is only ${s} s long and the cut needs ${NEED[n].toFixed(2)}: everything after it would come too early`,
        );
      for (let k = 0; k < Math.round(warm * FPS); k++)
        await p.page.evaluate(() => rig.step(1 / 60)); // settles before the camera rolls
      await p.page.evaluate(
        ([n, m]) => {
          rig.log = {sfx: [], voice: [], engine: []};
          rig.t = 0;
          rig.mouths = m;
          SHOTS[n].roll?.(__game, __input, kit);
        },
        [n, mouths(n)],
      );
      const every = draft ? 15 : 1,
        ff = spawn(
          'ffmpeg',
          [
            '-v',
            'error',
            '-y',
            '-f',
            'image2pipe',
            '-c:v',
            'mjpeg',
            '-framerate',
            String(FPS / every),
            '-i',
            '-',
            ...(draft
              ? [
                  '-vf',
                  'scale=384:-1,tile=5x6:padding=4',
                  '-frames:v',
                  '1',
                  `${out}/${n}.jpg`,
                ]
              : [
                  '-vf',
                  'scale=in_range=pc:out_range=tv,format=yuv420p',
                  '-c:v',
                  'libx264',
                  '-preset',
                  'veryfast',
                  '-crf',
                  '12',
                  '-r',
                  '60',
                  `${out}/${n}.mp4`,
                ]),
          ],
          {stdio: ['pipe', 'inherit', 'inherit']},
        ),
        done = new Promise(r => ff.on('close', r));
      let open = true;
      void done.then(() => {
        open = false;
      });
      ff.stdin.on('error', () => {
        open = false;
      });
      for (
        let k = 0;
        k < Math.round(Math.min(s, draft ? 7.5 : 99) * FPS) && open;
        k++
      ) {
        await p.page.evaluate(() => rig.step(1 / 60));
        if (k % every) continue;
        const {data} = await p.cdp.send('Page.captureScreenshot', {
          format: 'jpeg',
          quality: 96,
          optimizeForSpeed: true,
          ...(DENSE > 1 && !draft
            ? {clip: {x: 0, y: 0, width: W, height: H, scale: DENSE}}
            : {}),
        });
        if (!ff.stdin.write(Buffer.from(data, 'base64')))
          await Promise.race([
            new Promise(r => ff.stdin.once('drain', r)),
            done,
          ]);
      }
      ff.stdin.end();
      await done;
      writeFileSync(
        `${out}/${n}.json`,
        JSON.stringify(await p.page.evaluate(() => rig.log)),
      );
      console.log(
        `${n}  ${s}s  in ${((Date.now() - t0) / 1000).toFixed(0)}s  voices ${JSON.stringify(await p.page.evaluate(() => rig.log.voice))}`,
      );
    } catch (e) {
      console.log('FAIL', n, String(e).slice(0, 600));
      await p.close().catch(() => {});
      p = await player(open);
    }
    if (p.errors.length) {
      console.log(
        '  page:',
        [...new Set(p.errors)].slice(0, 2).join('\n').slice(0, 700),
      );
      p.errors.length = 0;
    }
  }
  await p?.close();
};
await Promise.all(
  Array.from(
    {length: Math.min(jobs.length, +(process.env.WORKERS ?? 2))},
    worker,
  ),
);
await b.close();
process.exit(0);
