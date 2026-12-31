// What is heard and written in the teaser "Signature required", in seconds on the timeline of edit.mjs. The same form as ../script.mjs.
import {readFileSync} from 'node:fs';
import {BLOW, BLOWS, TOTAL, when} from './edit.mjs';
const lines = JSON.parse(
  readFileSync(
    new URL('../../../src/story/lines.json', import.meta.url),
    'utf8',
  ),
);
const FIRST = when('i_sun1'),
  H = when('s_hall'),
  ASK = when('card#2'),
  END = when('card#3'),
  EVENING = H + 4.75;
// Her greeting is one line in the game. Here a black picture comes between its two halves: see `takes`. Both are written large, because most people see a teaser without sound.
export const VOICES = [
  {
    file: 'od_1.nikos',
    at: when('s_back') + 1.7,
    who: 'Nikos',
    text: lines.od_1[1],
  },
  {
    file: 'od_2.danae',
    at: when('s_face') + 0.45,
    who: 'Danae',
    text: lines.od_2[1],
  },
  {file: 'evening.danae', at: EVENING, who: '', text: ''},
  {file: 'signature.danae', at: ASK + 0.45, who: '', text: ''},
];
export const TITLES = [
  [
    EVENING - 0.02,
    ASK - 0.05,
    'hit',
    '<h2 style="font-size:100px;margin-bottom:640px">Good evening. Delivery.</h2>',
    0.15,
    0.1,
  ],
  [ASK + 0.42, END - 0.3, 'big', '<h2>We need a signature.</h2>', 0.15, 0.3],
  [
    END + 0.15,
    TOTAL - 0.1,
    'logo',
    '<h1 style="margin-top:170px">NYKTOMACHIA</h1><h2 style="color:#f7efdf">Two couriers. One parcel. One door.</h2>',
    0.12,
    0.5,
  ],
  [
    END + 1.1,
    TOTAL - 0.1,
    'foot',
    '<p>Alpha version. Play it free in your browser.</p><small>github.com/SingleTakeStudios/nyktomachia</small><small style="font-size:27px;margin-top:14px">Maps © OpenStreetMap contributors. 3D models by many authors (CC BY 4.0), synthetic voices: see CREDITS.md</small>',
    0.4,
    0.5,
  ],
];
const beats = [];
for (let t = 0.5; t < FIRST - 0.6; t += 1.15)
  beats.push(['heartbeat', t, 0.35 + t * 0.02, 1, 0.005, 0.2]);
export const NAME = 'Nyktomachia: Signature required',
  SOUND = {
    songs: [
      ['dread', when('s_box'), FIRST + BLOWS.length * BLOW, 0.5, 3, 0.02],
      ['finale', END, TOTAL, 0.8, 0.005, 1.2],
    ],
    quiet: [
      'card',
      'i_sun1',
      'i_sun3',
      'eiffel',
      'ben',
      'two_suns',
      'their_fall',
    ],
    level: {
      s_feet: 1.6,
      s_box: 1.3,
      s_back: 1.3,
      s_face: 0.6,
      i_boom: 0.5,
      i_wheel_beam: 0.4,
      s_hall: 0.6,
    },
    sea: [],
    risers: [
      [FIRST, 2.2, 0.3],
      [H, 1.4, 0.35],
    ],
    hits: [
      ...beats,
      ['door', H + 1.1, 0.7, 0.45, 0.01, 0.8],
      ['mothership', H + 1.2, 0.5, 0.7, 0.8, 1.5],
      ['heartbeat', H + 0.3, 0.7, 0.9, 0.005, 0.2],
    ],
    braams: [[END, 0.6]],
    drops: [
      ...BLOWS.map((_, i) => [FIRST + i * BLOW, 0.75]),
      [ASK, 0.5],
      [END, 0.8],
    ],
    drums: [],
    takes: {'evening.danae': 'evening', 'signature.danae': 'signature'},
  };
