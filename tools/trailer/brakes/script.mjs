// What is heard and written in the joke trailer, in seconds on the timeline of edit.mjs. The same form as ../script.mjs. Everybody speaks lines of the game.
import {readFileSync} from 'node:fs';
import {TOTAL, when} from './edit.mjs';
const lines = JSON.parse(
    readFileSync(
      new URL('../../../src/story/lines.json', import.meta.url),
      'utf8',
    ),
  ),
  WHO = {
    nikos: 'Nikos',
    danae: 'Danae',
    heleny: 'Heleny',
    dora: 'Dora',
    prof: 'The Professor',
    tak: 'Tak',
    nar: '',
  };
const G = when('h_give'),
  SHARP = G + 2.02,
  W = when('h_who'),
  M = when('i_menu'),
  Z = when('card#5'),
  P = when('h_careful'),
  UP = when('gift_up');
/** Only the last sentence of what the Professor says there: see `takes`. */
const CUT = {'og_5.prof': 'Did you scratch the engine?'};
export const VOICES = [
  ['in_earth.nar', 0.4],
  ['b_fast.nikos', when('leap') + 0.35],
  ['m1_dora.dora', when('joke_side') + 0.1],
  ['m1_wheels.danae', when('joke_stop') + 0.12],
  ['v_boat1.nikos', when('boat_a') + 0.1],
  ['v_boat2.danae', when('boat_b') + 1.13],
  ['a1_park.nikos', when('parking') + 0.12],
  ['dp_k.danae', when('runway') + 0.1],
  ['v_player1.nikos', P + 0.1],
  ['v_player2.danae', when('joke_stop#2') - 0.05],
  ['hl_thanks.heleny', G + 0.2],
  ['hl_who.nikos', W + 0.05],
  ['hl_end.danae', W + 2.95],
  ['og_3.nikos', when('gift_ask') + 0.35],
  ['og_4.tak', when('gift_tak') + 0.45],
  ['og_5.prof', Z + 0.9],
  ['og_6.danae', Z + 3],
].map(([file, at]) => {
  const [id, who] = file.split('.');
  return {file, at, who: WHO[who], text: CUT[file] ?? lines[id][1]};
});
const at = (style, html) =>
    `<div style="position:absolute;text-align:left;${style}">${html}</div>`,
  live = (q, c) =>
    at(
      'left:64px;top:52px;display:flex;gap:18px;font:600 46px Barlow',
      `<span style="background:#e0263a;padding:4px 22px;border-radius:8px">● LIVE</span><span style="background:${c};padding:4px 22px;border-radius:8px">${q}</span>`,
    );
const card = (id, len, text) => [
  when(id) + 0.08,
  when(id) + len - 0.05,
  'big',
  `<h2>${text}</h2>`,
  0.12,
  0.05,
];
export const TITLES = [
  card('card', 1.7, 'This winter'),
  card('card#2', 1.3, 'One van'),
  card('card#3', 1.3, 'One marriage'),
  card('card#4', 1.3, 'No plan'),
  [G, SHARP, 'badge', live('240p', '#4a4f5c'), 0.01, 0.01],
  [SHARP, W, 'badge', live('4K', '#3f9a1c'), 0.01, 0.01],
  [
    M + 0.15,
    Z - 0.1,
    'logo',
    '<h1>NYKTOMACHIA</h1><h2>Does it have brakes?</h2>',
    0.12,
    0.3,
  ],
  [
    M + 1,
    Z - 0.1,
    'foot',
    '<p>Alpha version. Play it free in your browser.</p><small>github.com/SingleTakeStudios/nyktomachia</small><small style="font-size:27px;margin-top:14px">Maps © OpenStreetMap contributors. 3D models by many authors (CC BY 4.0), synthetic voices: see CREDITS.md</small>',
    0.3,
    0.3,
  ],
];
/** Serious music, cut off dead whenever somebody opens their mouth. */
const solemn = (from, to, off) => ['dread', from, to, 0.8, 0.02, 0.02, off],
  braam = ['card', 'card#2', 'card#3', 'card#4'].map(c => [
    when(c) + 0.05,
    0.55,
  ]);
export const NAME = 'Nyktomachia: Does it have brakes?',
  SOUND = {
    songs: [
      ['dread', 0, when('leap') + 0.2, 0.8, 0.6, 0.02],
      solemn(when('card#2'), when('joke_side'), 20),
      [
        'radio_sunny',
        when('joke_side'),
        when('joke_wide') + 2.2,
        0.4,
        0.05,
        0.02,
      ],
      solemn(when('card#3'), when('boat_a'), 20),
      ['radio_lofi', when('boat_a'), when('boat_b') + 1, 0.35, 0.3, 0.02],
      solemn(when('card#4'), when('parking'), 20),
      ['radio_rebetiko', P, when('joke_hud') + 5.2, 0.4, 0.2, 0.02],
      ['farewell', when('gift_all'), when('gift_ask') + 0.25, 0.7, 0.4, 0.02],
      ['finale', UP + 1.6, Z, 0.75, 0.3, 0.25],
    ],
    quiet: [
      'card',
      'h_give',
      'h_who',
      'gift_ask',
      'gift_tak',
      'i_menu',
      'i_earth',
    ],
    level: {
      leap: 0.9,
      joke_side: 0.6,
      joke_wide: 0.8,
      boat_a: 0.4,
      boat_b: 0.4,
      parking: 0.5,
      h_careful: 0.5,
      joke_hud: 0.8,
      joke_stop: 0.5,
      runway: 0.6,
    },
    sea: [],
    risers: [
      [when('card'), 1.6, 0.3],
      [M, 1.2, 0.25],
    ],
    hits: [
      ['cash', SHARP, 0.6, 1, 0.002, 0.2],
      ['explosion', Z + 0.1, 0.9, 0.9, 0.002, 0.7],
      ['skid', Z - 0.35, 0.8, 1, 0.005, 0.1],
    ],
    braams: braam,
    drops: [
      [when('card'), 0.7],
      [M, 0.7],
    ],
    drums: [],
    takes: {'og_5.prof': 'scratch'},
  };
