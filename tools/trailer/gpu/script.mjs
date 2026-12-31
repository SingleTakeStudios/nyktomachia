// What is heard and written in the teaser "Now in 4K", in seconds on the timeline of edit.mjs. The same form as ../script.mjs. Everybody speaks lines of the game.
import {readFileSync} from 'node:fs';
import {TOTAL, when} from './edit.mjs';
const lines = JSON.parse(
    readFileSync(
      new URL('../../../src/story/lines.json', import.meta.url),
      'utf8',
    ),
  ),
  WHO = {nikos: 'Nikos', danae: 'Danae', heleny: 'Heleny'},
  F = when('fast1'),
  H = when('hello'),
  G = when('give'),
  D = when('fan'),
  A = when('away');
/** The moment the stream turns sharp: see `give` in shots.js. */
const SHARP = G + 2.02;
export const VOICES = [
  ['hl_box.nikos', 0.15],
  ['hl_brake.danae', when('careful') + 0.08],
  ['hl_drones.nikos', when('drones') + 0.1],
  ['hl_hello.heleny', H + 0.15],
  ['hl_thanks.heleny', G + 0.2],
  ['hl_who.nikos', when('who') + 0.05],
  ['hl_end.danae', when('who') + 2.85],
].map(([file, at]) => {
  const [id, who] = file.split('.');
  return {file, at, who: WHO[who], text: lines[id][1]};
});
const at = (style, html) =>
  `<div style="position:absolute;text-align:left;${style}">${html}</div>`;
const live = (q, c) =>
  at(
    'left:64px;top:52px;display:flex;gap:18px;font:600 46px Barlow',
    `<span style="background:#e0263a;padding:4px 22px;border-radius:8px">● LIVE</span><span style="background:${c};padding:4px 22px;border-radius:8px">${q}</span>`,
  );
const chat = [
  [0.3, 'owlvan_fan', 'is that the box??'],
  [0.8, 'kypseli_cat', 'who is this, i see 9 pixels'],
  [1.35, 'xX_nikos_Xx', 'WE CARRIED THAT'],
  [2.3, 'kypseli_cat', 'OH. hi Heleny'],
  [2.8, 'drone_0417', 'hello human'],
];
const talk = t =>
  at(
    'right:60px;top:52px;width:560px;background:rgb(8 12 24/.72);border-radius:12px;padding:20px 26px;font:500 34px/1.45 Barlow',
    `<b style="color:#ff7a2f">CHAT</b>${chat.map(([s, who, say]) => `<div style="opacity:${t > s ? 1 : 0}"><b style="color:#7bd13a">${who}</b> ${say}</div>`).join('')}`,
  );
/** Five minutes, as they feel at that speed. */
const clock = t => {
  const s = Math.max(9, Math.round(299 - t * 31));
  return at(
    'right:64px;top:52px;font:400 60px Saira;text-align:right',
    `<div style="font:600 34px Barlow;color:#ffc83d">SHE GOES LIVE IN</div>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`,
  );
};
export const TITLES = [
  [
    0.35,
    2.9,
    'badge',
    at(
      'left:70px;top:56px',
      '<h2 style="font-size:112px;color:#ff7a2f">Now in 4K</h2><p style="font-size:46px;margin-top:10px">A side delivery in Athens</p>',
    ),
    0.2,
    0.15,
  ],
  [F, H, 'badge', clock, 0.05, 0.05],
  [G, SHARP, 'badge', live('240p', '#4a4f5c'), 0.01, 0.01],
  [SHARP, when('who'), 'badge', live('4K', '#3f9a1c'), 0.01, 0.01],
  [G, when('who'), 'badge', talk, 0.01, 0.01],
  [
    D + 0.75,
    A,
    'badge',
    at(
      'left:50%;top:110px;transform:translateX(-50%);background:rgb(8 12 24/.85);border:4px solid #7bd13a;border-radius:16px;padding:18px 44px;font:600 54px Barlow;white-space:nowrap',
      '<span style="color:#7bd13a">drone_0417</span> just subscribed!',
    ),
    0.12,
    0.05,
  ],
  [
    A + 0.2,
    TOTAL - 0.1,
    'logo',
    '<h1 style="font-size:220px">NYKTOMACHIA</h1><h2 style="color:#f7efdf">Two couriers. One van. An alien invasion.</h2>',
    0.12,
    0.3,
  ],
  [
    A + 1,
    TOTAL - 0.1,
    'foot',
    '<p>Alpha version. Play it free in your browser.</p><small>github.com/SingleTakeStudios/nyktomachia</small><small style="font-size:27px;margin-top:14px">Maps © OpenStreetMap contributors. 3D models by many authors (CC BY 4.0), synthetic voices: see CREDITS.md</small>',
    0.3,
    0.3,
  ],
];
export const NAME = 'Nyktomachia: Now in 4K',
  SOUND = {
    songs: [
      ['radio_sunny', 0, F - 0.12, 0.55, 0.02, 0.05],
      ['battle', F, H, 0.95, 0.005, 0.12],
      ['radio_lofi', H, SHARP, 0.4, 0.2, 0.02],
      ['radio_sunny', A, TOTAL, 0.95, 0.01, 0.4],
    ],
    quiet: ['box', 'pair', 'give', 'who', 'fan', 'away'],
    level: {
      careful: 0.6,
      fast1: 1.1,
      fast2: 1.1,
      fast3: 1.1,
      drones: 0.8,
      hello: 0.6,
    },
    sea: [],
    risers: [
      [F, 0.7, 0.22],
      [SHARP, 0.8, 0.2],
    ],
    hits: [
      ['skid', F, 0.7, 1, 0.005, 0.2],
      ['skid', when('fast3'), 0.55, 1.1, 0.005, 0.2],
      ['cash', SHARP, 0.7, 1, 0.002, 0.2],
      ['pickup', D + 0.75, 0.8, 1, 0.002, 0.2],
    ],
    drops: [
      [F, 0.5],
      [SHARP, 0.45],
      [A, 0.6],
    ],
    takes: {},
  };
