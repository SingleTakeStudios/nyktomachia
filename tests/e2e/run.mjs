// End-to-end: a bot plays every mission, each in its own page, three at a time.  Usage: node run.mjs [missionIndex | a missionIndex ...]   0-13 are the island, a0-a5 Athens, t0-t5 Thessaloniki, s0-s5 Serres, x0-x5 Xanthi, i0-i5 Istanbul, k0-k5 Moscow, g0-g2 Tbilisi, d0-d5 Dubai, b0-b2 Mumbai, h0-h5 Shanghai, j0-j5 Tokyo, y0-y2 Sydney, u0-u0 Antarctica, r0-r2 Rio de Janeiro, f0-f2 San Francisco, n0-n5 New York, l0-l2 London, p0-p5 Paris, c0-c2 Cape Town, w0-w2 Nairobi, e0-e5 Cairo, v0 Athens again, q0-q2 their harbour, z0-z2 their factory, o0-o2 their capital, fin the end
import {launch} from './browser.mjs';
import {readFileSync} from 'node:fs';
const want = process.argv.slice(2),
  jobs = want.length
    ? want
    : [
        ...Array.from({length: 14}, (_, i) => `${i}`),
        'a0',
        'a1',
        'a2',
        'a3',
        'a4',
        'a5',
        't0',
        't1',
        't2',
        't3',
        't4',
        't5',
        's0',
        's1',
        's2',
        's3',
        's4',
        's5',
        'x0',
        'x1',
        'x2',
        'x3',
        'x4',
        'x5',
        'i0',
        'i1',
        'i2',
        'i3',
        'i4',
        'i5',
        'k0',
        'k1',
        'k2',
        'k3',
        'k4',
        'k5',
        'g0',
        'g1',
        'g2',
        'd0',
        'd1',
        'd2',
        'd3',
        'd4',
        'd5',
        'b0',
        'b1',
        'b2',
        'h0',
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'j0',
        'j1',
        'j2',
        'j3',
        'j4',
        'j5',
        'y0',
        'y1',
        'y2',
        'u0',
        'r0',
        'r1',
        'r2',
        'f0',
        'f1',
        'f2',
        'n0',
        'n1',
        'n2',
        'n3',
        'n4',
        'n5',
        'l0',
        'l1',
        'l2',
        'p0',
        'p1',
        'p2',
        'p3',
        'p4',
        'p5',
        'c0',
        'c1',
        'c2',
        'w0',
        'w1',
        'w2',
        'e0',
        'e1',
        'e2',
        'e3',
        'e4',
        'e5',
        'v0',
        'q0',
        'q1',
        'q2',
        'z0',
        'z1',
        'z2',
        'o0',
        'o1',
        'o2',
        'fin',
      ],
  src = readFileSync(new URL('./bot.js', import.meta.url), 'utf8'),
  b = await launch(),
  name = m =>
    m === 'fin'
      ? m
      : /[atsxikgdbhjyurfnlpcwevqzo]/.test(m)
        ? `${m[0]}${+m.slice(1) + 1}`
        : `m${+m + 1}`;
let bad = 0;
const worker = async () => {
  for (let m = jobs.shift(); m !== undefined; m = jobs.shift()) {
    const {
      page,
      errors: all,
      close,
    } = await b.player(
      m[0] === 'a'
        ? '/?region=athens'
        : m[0] === 't'
          ? '/?region=thessaloniki'
          : m[0] === 's'
            ? '/?region=serres'
            : m[0] === 'x'
              ? '/?region=xanthi'
              : m === 'fin'
                ? '/?region=home'
                : m[0] === 'v'
                  ? '/?region=athens2'
                  : m[0] === 'q'
                    ? '/?region=harbour'
                    : m[0] === 'z'
                      ? '/?region=factory'
                      : m[0] === 'o'
                        ? '/?region=capital'
                        : m[0] === 'e'
                          ? '/?region=cairo'
                          : m[0] === 'w'
                            ? '/?region=nairobi'
                            : m[0] === 'c'
                              ? '/?region=capetown'
                              : m[0] === 'p'
                                ? '/?region=paris'
                                : m[0] === 'l'
                                  ? '/?region=london'
                                  : m[0] === 'n'
                                    ? '/?region=newyork'
                                    : m[0] === 'f'
                                      ? '/?region=sanfrancisco'
                                      : m[0] === 'r'
                                        ? '/?region=rio'
                                        : m[0] === 'u'
                                          ? '/?region=antarctica'
                                          : m[0] === 'y'
                                            ? '/?region=sydney'
                                            : m[0] === 'j'
                                              ? '/?region=tokyo'
                                              : m[0] === 'h'
                                                ? '/?region=shanghai'
                                                : m[0] === 'b'
                                                  ? '/?region=mumbai'
                                                  : m[0] === 'd'
                                                    ? '/?region=dubai'
                                                    : m[0] === 'g'
                                                      ? '/?region=tbilisi'
                                                      : m[0] === 'k'
                                                        ? '/?region=moscow'
                                                        : m[0] === 'i'
                                                          ? '/?region=istanbul'
                                                          : '/',
      {viewport: {width: 320, height: 180}, settings: {quality: 'low'}},
    );
    try {
      await page.waitForSelector('#s-main.on', {timeout: 45000});
      await page.evaluate(src);
      const r = await Promise.race([
        page.evaluate(
          i => window.bot(i),
          (m === 'fin'
            ? 121 - 81
            : Number(m.replace(/[atsxikgdbhjyurfnlpcwevqzo]/, ''))) +
            ({
              a: 14,
              t: 20,
              s: 26,
              x: 32,
              i: 38,
              k: 44,
              g: 50,
              d: 53,
              b: 59,
              h: 62,
              j: 68,
              y: 74,
              u: 77,
              r: 78,
              f: 81,
              n: 84,
              l: 90,
              p: 93,
              c: 99,
              w: 102,
              e: 105,
              v: 111,
              q: 112,
              z: 115,
              o: 118,
            }[m[0]] ?? 0),
        ),
        new Promise((_, n) =>
          setTimeout(() => n(new Error('bot timed out after 75 s')), 75000),
        ),
      ]);
      const errors = all.filter(e => !/^Audio "voice\//.test(e));
      /* missing recordings are for the unit tests */ const ok =
        r.done && r.id === name(m) && !r.bad && !errors.length;
      if (!ok) bad++;
      if (r.id !== name(m)) console.log('   played', r.id);
      console.log(
        `${ok ? 'PASS' : 'FAIL'} ${name(m)}  sim ${r.sim}s  wall ${(r.wall / 1000).toFixed(1)}s  retries ${r.fails}  lowest health ${r.minHp}  cash $${r.cash}`,
      );
      if (!ok || r.fails)
        console.log(
          '   ' + r.log.slice(process.env.LOG ? 0 : -9).join('\n   '),
        );
    } catch (e) {
      bad++;
      console.log(`FAIL ${name(m)} ${String(e).slice(0, 500)}`);
    }
    const errors = all.filter(e => !/^Audio "voice\//.test(e));
    if (errors.length) console.log([...new Set(errors)].slice(0, 3).join('\n'));
    await close();
  }
};
await Promise.all([worker(), worker()]);
await b.close();
process.exit(bad ? 1 : 0);
