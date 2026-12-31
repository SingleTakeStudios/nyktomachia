// Cuts the clips, draws the titles and captions, mixes the sound and writes the film.
// Usage: PYTHON=<python with numpy, scipy> node tools/trailer/build.mjs <clips dir> <narration dir> <out.mp4> [--preview] [--sound]      --sound keeps the picture of the last run; FILM=story, next or saga builds another trailer. A title may be a function of its own time and length, for words that move
import {execFileSync, spawn} from 'node:child_process';
import {existsSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launch} from '../../tests/e2e/browser.mjs';
const film = process.env.FILM ? `./${process.env.FILM}/` : './',
  {CUTS, TOTAL} = await import(`${film}edit.mjs`),
  {TITLES, VOICES, SOUND, NAME} = await import(`${film}script.mjs`);
const UHD = process.env.UHD ? 2 : 1,
  args = process.argv.slice(2),
  preview = args.includes('--preview'),
  [clips, vo, out] = args.filter(a => !a.startsWith('--')),
  FPS = 60,
  F = t => Math.round(t * FPS),
  here = f => fileURLToPath(new URL(f, import.meta.url)),
  plan = `${clips}/plan.json`,
  wav = `${clips}/mix.wav`;
const missing = CUTS.filter(
  c => c.shot !== 'card' && !existsSync(`${clips}/${c.shot}.json`),
).map(c => c.shot);
if (missing.length) {
  console.log('missing clips:', missing.join(' '));
  process.exit(1);
}
writeFileSync(
  plan,
  JSON.stringify({total: TOTAL, cuts: CUTS, voices: VOICES, sound: SOUND}),
);
const sound = new Promise((ok, no) =>
  spawn(
    process.env.PYTHON ?? 'python3',
    [here('./mix.py'), plan, clips, vo, wav],
    {stdio: 'inherit'},
  ).on('close', c => (c ? no(new Error('mix failed')) : ok())),
);

// captions: long lines are split at sentence ends, each part shown in proportion to its length
const length = f =>
    +execFileSync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'csv=p=0',
      f,
    ]),
  TAKE = SOUND.takes,
  caps = [];
for (const v of VOICES) {
  if (!v.text) continue;
  const d = length(
      TAKE[v.file]
        ? `${vo}/${TAKE[v.file]}.wav`
        : here(`../../public/audio/voice/${v.file}.mp3`),
    ),
    parts = v.text.match(/[^.?!]+[.?!]+/g).reduce((a, s) => {
      if (a.length && a.at(-1).length + s.length < 62) a[a.length - 1] += s;
      else a.push(s.trim());
      return a;
    }, []),
    all = parts.join('').length;
  let t = v.at;
  for (const p of parts) {
    const n = t + (d * p.length) / all;
    caps.push([
      t,
      n - 0.02,
      'cap',
      `<p>${v.who ? `<b>${v.who}</b>` : ''}${p}</p>`,
      0.08,
      0.08,
    ]);
    t = n;
  }
}
for (const [i, a] of caps.entries())
  for (const b of caps.slice(i + 1))
    if (b[0] < a[1] - 0.02 && a[0] < b[1])
      throw new Error(
        `two people speak at once at ${b[0].toFixed(1)} s: ${a[3]} ${b[3]}`,
      );
const layers = [...TITLES, ...caps];

const silent = `${clips}/picture${preview ? '-preview' : ''}.mp4`;
let drawn = 0;
if (!args.includes('--sound') || !existsSync(silent)) {
  const b = await launch(),
    {page} = await b.player('/tools/trailer/titles.html', {
      viewport: {width: 1920, height: 1080},
      dense: UHD,
    });
  await page.evaluate(() =>
    Promise.all(
      ['400 40px Saira', '500 40px Barlow', '600 40px Barlow'].map(f =>
        document.fonts.load(f),
      ),
    ),
  );
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setDefaultBackgroundColorOverride', {
    color: {r: 0, g: 0, b: 0, a: 0},
  });
  const real = CUTS.filter(c => c.shot !== 'card'),
    used = CUTS.map((c, i) => ({
      ...c,
      n: F(CUTS[i + 1]?.at ?? TOTAL) - F(c.at),
      k: c.shot === 'card' ? -1 : real.indexOf(c),
    }));
  const graph =
    used
      .map((c, i) =>
        c.k < 0
          ? `color=black:s=${1920 * UHD}x${1080 * UHD}:r=60,format=yuv420p,trim=end_frame=${c.n},setsar=1[c${i}]`
          : `[${c.k}:v]trim=start_frame=${F(c.from)}:end_frame=${F(c.from) + c.n},setpts=PTS-STARTPTS,tpad=stop=20:stop_mode=clone,trim=end_frame=${c.n},setsar=1,format=yuv420p[c${i}]`,
      )
      .join(';') +
    `;${used.map((_, i) => `[c${i}]`).join('')}concat=n=${used.length}:v=1[cut];[cut][${real.length}:v]overlay=format=auto:eof_action=pass${preview ? ',scale=960:-2' : ''},format=yuv420p[v]`;
  const ff = spawn(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        ...real.flatMap(c => ['-i', `${clips}/${c.shot}.mp4`]),
        '-f',
        'image2pipe',
        '-c:v',
        'png',
        '-framerate',
        '60',
        '-i',
        '-',
        '-filter_complex',
        graph,
        '-map',
        '[v]',
        '-c:v',
        'libx264',
        '-preset',
        preview ? 'ultrafast' : 'fast',
        '-crf',
        preview ? '26' : '19',
        '-maxrate',
        `${24 * UHD}M`,
        '-bufsize',
        `${48 * UHD}M`,
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        silent,
      ],
      {stdio: ['pipe', 'inherit', 'inherit']},
    ),
    done = new Promise((ok, no) =>
      ff.on('close', c => (c ? no(new Error('ffmpeg failed')) : ok())),
    );
  ff.stdin.on('error', () => {});
  let last = null,
    png = null;
  const total = F(TOTAL),
    step = preview ? 1 / 30 : 1 / 60;
  for (let f = 0; f < total; f++) {
    const t = preview ? Math.floor(f / 2) * step : f / FPS,
      html = layers
        .filter(l => t >= l[0] && t < l[1])
        .map(([a, z, cls, h, i, o]) => {
          const k = Math.max(0, Math.min(1, (t - a) / i, (z - t) / o)),
            e = 1 - (1 - k) ** 3,
            slow = ['big', 'studio'].includes(cls)
              ? 1 + (t - a) * 0.012
              : cls === 'hit'
                ? 1 + (1 - e) * 0.18
                : 1;
          return `<div class="b ${cls}" style="opacity:${e.toFixed(3)};transform:scale(${slow.toFixed(4)})${cls === 'name' ? ` translateX(${((1 - e) * -60).toFixed(1)}px)` : ''}">${typeof h === 'function' ? h(t - a, z - a) : h}</div>`;
        })
        .join('');
    if (html !== last) {
      last = html;
      drawn++;
      await page.evaluate(
        h => {
          document.body.innerHTML = h;
        },
        html &&
          `<div style="position:absolute;inset:0;opacity:.985">${html}</div>`,
      );
      png = Buffer.from(
        (
          await cdp.send('Page.captureScreenshot', {
            format: 'png',
            optimizeForSpeed: true,
            ...(UHD > 1
              ? {clip: {x: 0, y: 0, width: 1920, height: 1080, scale: UHD}}
              : {}),
          })
        ).data,
        'base64',
      );
      if (png[25] !== 6)
        throw new Error(
          `the titles at ${t.toFixed(2)} s leave nothing transparent: ffmpeg would restart its filters there and lose the end of the film`,
        );
    }
    if (!ff.stdin.write(png))
      await Promise.race([new Promise(r => ff.stdin.once('drain', r)), done]);
  }
  ff.stdin.end();
  await done;
  await b.close();
}
await sound;
const m = JSON.parse(
  /\{[^{}]*"input_i"[^{}]*\}/.exec(
    execFileSync('sh', [
      '-c',
      `ffmpeg -hide_banner -i "$0" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1`,
      wav,
    ]).toString(),
  )[0],
);
execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-i',
    silent,
    '-i',
    wav,
    '-map',
    '0:v',
    '-map',
    '1:a',
    '-c:v',
    'copy',
    '-af',
    `volume=${(-14 - m.input_i).toFixed(2)}dB,aresample=192000,alimiter=limit=0.72:attack=4:release=60:level=disabled,aresample=48000`,
    '-ar',
    '48000',
    '-c:a',
    'aac',
    '-b:a',
    '256k',
    '-movflags',
    '+faststart',
    '-metadata',
    `title=${NAME}`,
    '-metadata',
    'artist=Single Take Studios',
    out,
  ],
  {stdio: 'inherit'},
);
console.log(
  `${out}  ${TOTAL.toFixed(1)} s, ${drawn} title frames drawn, loudness in ${m.input_i} LUFS`,
);
process.exit(0);
