// Close-up character shots for reviewing poses.  Usage: node tests/e2e/studio.mjs <outDir> [name ...]
import {launch} from './browser.mjs';
import {mkdirSync} from 'node:fs';
const [out = 'tests/e2e/shots', ...only] = process.argv.slice(2);
mkdirSync(out, {recursive: true});
const M = 'hero_m',
  F = 'hero_f',
  guns = ['pistol', 'rifle', 'shotgun', 'launcher', 'arc'];
const S = {
  lineup: [
    0,
    Array.from(
      [
        'hero_m',
        'hero_f',
        'ped_suit_m',
        'ped_suit_f',
        'ped_hoodie_f',
        'ped_green_f',
        'ped_tee_f',
        'ped_jacket_m',
        'ped_denim_m',
        'ped_tweed_m',
        'ped_worker_m',
        'ped_tee_m',
      ],
      (model, i) => ({model, x: (i - 5.5) * 0.85}),
    ),
    [0, 1.3, 11, 0, 0.95, 0, 27],
  ],
  army: [
    0,
    [
      'hero_army_f',
      'hero_army_m',
      'sergeant_m',
      'soldier_a_m',
      'soldier_b_m',
      'soldier_c_f',
    ].map((model, i) => ({
      model,
      x: (i - 2.5) * 0.95,
      gun: i > 2 ? 'rifle' : undefined,
      aim: i === 4 ? 1 : 0,
    })),
    [0, 1.3, 7, 0, 0.95, 0, 27],
  ],
  armyfaces: [
    0,
    [
      {model: 'hero_army_f', x: 0.35},
      {model: 'hero_army_m', x: -0.35},
    ],
    [0, 1.6, 2.3, 0, 1.5, 0, 28],
  ],
  faces: [
    0,
    [
      {model: F, x: 0.3},
      {model: M, x: -0.3},
    ],
    [0, 1.62, 2.1, 0, 1.55, 0, 26],
  ],
  walk: [
    0,
    ['Walk', 'Jog', 'Run', 'Look', 'Talk', 'Fall'].map((clip, i) => ({
      model: i % 2 ? F : M,
      clip,
      x: (i - 2.5) * 1.3,
      yaw: 0.9,
    })),
    [0, 1.2, 8, 0, 0.9, 0, 32],
  ],
  oneshots: [
    0,
    [
      ['Roll', 0.4],
      ['Death', 2.3],
      ['Kneel', 1.5],
      ['Throw', 0.45],
    ].map(([once, time], i) => ({
      model: i % 2 ? F : M,
      once,
      time,
      x: (i - 1.5) * 1.9,
      yaw: 0.9,
      gun: i ? undefined : 'pistol',
    })),
    [0, 1.4, 8, 0, 0.7, 0, 34],
  ],
  misc: [
    0,
    [
      {model: M, carry: true, clip: 'Walk', x: -2},
      {model: F, carry: true, x: -1, yaw: 0.8},
      {model: M, seated: 'bike', x: 0.2, yaw: 1.2},
      {model: F, seated: 'bike', rest: 'waist', x: 1.3, yaw: 1.2},
      {model: F, seated: 'car', clip: 'Sit', x: 2.4, yaw: 0.8},
    ],
    [0, 1.4, 7.5, 0, 0.8, 0, 36],
  ],
  strafe: [
    0,
    [0, 0.8, 1.55, -1.55, -0.8].map((leg, i) => ({
      model: i % 2 ? F : M,
      clip: 'Jog',
      leg,
      gun: 'rifle',
      aim: 1,
      x: (i - 2) * 1.2,
      time: 1.2,
    })),
    [0, 1.3, 7.5, 0, 0.9, 0, 33],
  ],
  pitch: [
    0,
    [-0.6, 0, 0.6].flatMap((pitch, i) =>
      ['rifle', 'pistol'].map((gun, j) => ({
        model: j ? F : M,
        gun,
        aim: 1,
        pitch,
        x: (i * 2 + j - 2.5) * 1.15,
        yaw: 1.1,
      })),
    ),
    [0, 1.3, 7.5, 0, 1, 0, 34],
  ],
};
for (const g of guns) {
  S[`aim_${g}`] = [
    0,
    [0.35, 1.57, 2.6].map((yaw, i) => ({
      model: i === 1 ? F : M,
      gun: g,
      aim: 1,
      yaw,
      x: (i - 1) * 1.15,
    })),
    [0, 1.45, 4.6, 0, 1.2, 0, 30],
  ];
  S[`ready_${g}`] = [
    0,
    [
      ['Idle', 0.2],
      ['Run', 0.7],
      ['Idle', -0.8],
    ].map(([clip, yaw], i) => ({
      model: i === 1 ? F : M,
      gun: g,
      clip,
      yaw,
      x: (i - 1) * 1.15,
    })),
    [0, 1.3, 5.2, 0, 0.98, 0, 30],
  ];
  S[`gun_${g}`] = null;
  const T = {
    pistol: [0.1, 0.34, 0.56, 0.66, 0.79, 0.87],
    rifle: [0.13, 0.23, 0.42, 0.57, 0.67, 0.87],
    shotgun: [0.14, 0.24, 0.27, 0.6, 0.82, 0.87],
    launcher: [0.14, 0.23, 0.27, 0.33, 0.6, 0.77],
    arc: [0.13, 0.24, 0.43, 0.6, 0.68, 0.9],
  }[g];
  S[`reload_${g}`] = [
    0,
    T.map((reload, i) => ({
      model: i % 2 ? F : M,
      gun: g,
      aim: i % 2,
      reload,
      yaw: 0.55,
      x: (i - 2.5) * 0.85,
    })),
    [0, 1.4, 5.6, 0, 1.15, 0, 27],
  ];
  S[`hands_${g}`] = [
    0,
    [{model: M, gun: g, aim: 1, yaw: 1.3}],
    [0.35, 1.5, 1.35, 0.3, 1.42, 0, 34],
  ];
}
const b = await launch(),
  names = Object.keys(S).filter(
    n => !only.length || only.some(o => n.startsWith(o)),
  ),
  {page, errors} = await b.player('/dev-people.html', {
    viewport: {width: 1200, height: 640},
  });
try {
  await page.waitForFunction(() => window.ready, null, {timeout: 15000});
} catch {
  console.log('studio did not start:', errors.slice(0, 5));
  await b.close();
  process.exit(1);
}
for (const n of names) {
  await page.evaluate(
    ([n, s]) => {
      window.clear();
      if (n.startsWith('gun_')) {
        window.gun(n.slice(4));
        window.view(1.6, 1, 0.1, 0, 1, 0.1, 38);
      } else {
        window.setup(s[1]);
        window.view(...s[2]);
      }
    },
    [n, S[n]],
  );
  await page.screenshot({path: `${out}/${n}.png`});
}
console.log(
  [...new Set(errors)].slice(0, 5).join('\n---\n') || 'no page errors',
);
await b.close();
process.exit(0);
