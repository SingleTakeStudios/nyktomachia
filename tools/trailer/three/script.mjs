// What is heard and written in the third story trailer, in seconds on the timeline of edit.mjs. The same form as ../script.mjs. The people speak lines of the game, some of them cut shorter (`takes`); what the narrator says over the cities is in narration.json.
import {readFileSync} from 'node:fs';
import {BEAT, when} from './edit.mjs';
const json = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')),
  lines = json('../../../src/story/lines.json'),
  told = json('./narration.json');
const WHO = {
    nikos: 'Nikos',
    danae: 'Danae',
    prof: 'Professor Galanis',
    radio: 'Radio Meltemi',
    nar: '',
    iordanis: 'Iordanis, Xanthi',
    sgt: 'Sergeant Drakos',
    sal: 'Sal, New York',
    vinnie: 'Vinnie, London',
    jussara: 'Jussara, Rio',
    merle: 'Merle, Sydney',
    colette: 'Colette, Paris',
    lali: 'Lali, Tbilisi',
    thandi: 'Thandi, Cape Town',
    kamau: 'Kamau, Nairobi',
    layla: 'Layla, Cairo',
    noor: 'Noor, Dubai',
    eldri: 'Eldri',
  },
  M = when('menu'),
  T = when('lift'),
  W = BEAT.war;
/** The pieces: what is left of the line. */
const PIECE = {
  comet:
    "That object from last night isn't a comet. It's slowing down. Comets don't slow down.",
  bigger: "It's bigger than Athens. And there are more of them behind it.",
  people:
    "There's something above the island. Please, stay inside. Go and be with your people.",
  speak: 'You will have to speak up.',
  war: "This isn't a raid, it's a war, and I need everyone who can hold a gun.",
  drop: "It ain't hanging. It's dropping.",
  eight: "I'm gonna need about eight million.",
  count:
    "This is Sal. I'm the super. I know we don't talk in the elevator. I know. But everybody put your hands up now. Higher. You on the fire escape, both hands. On three.",
  one: 'One.',
  two: 'Two.',
  london:
    "London! I ain't gonna ask you nicely! Shut up, all of you, and listen!",
  marcel: 'Marcel! Now!',
  thieves: 'Good evening, thieves.',
  noon: "Twelve o'clock! Hands over your ears!",
  sign: "A hundred and ninety-three countries have signed it. One signature is missing, and it's rather far away.",
  home: 'And when you go to our home, and you will go, do not go as we came.',
  walk: 'We will walk behind you. All of us.',
};
export const VOICES = [
  ['comet.prof', when('i_fleet1') + 0.25],
  ['bigger.prof', when('fleet') + 0.3],
  ['people.radio', when('i_sun1') + 0.3],
  ['t_one.nar', when('athens0') + 0.3],
  ['x1_lead.danae', when('hush') + 0.45],
  ['speak.iordanis', when('hush') + 3.75],
  ['t_second.nar', when('l_mos') + 0.5],
  ['t_street.nar', when('dub') + 0.2],
  ['t_rope.nar', when('l_sha') + 0.5],
  ['t_run.nar', when('rio') + 0.4],
  ['t_floor.nar', when('nyc') + 0.4],
  ['t_each.nar', when('l_par') + 0.6],
  ['t_last.nar', when('nai') + 0.2],
  ['v_player1.nikos', when('joke_side') + 0.5],
  ['v_player2.danae', when('joke_stop') + 0.4],
  ['war.sgt', when('sgt') + 0.1],
  ['rc_4.nikos', when('here') + 0.05],
  ['drop.sal', when('nyc#2') + 0.2],
  ['eight.sal', when('hands') + 0.25],
  ['count.sal', when('sal') + 0.05],
  ['one.sal', when('hear_cap') + 0.05],
  ['two.sal', when('hear_nai') + 0.05],
  ['london.vinnie', when('vinnie') - 0.3],
  ['rf_1.jussara', when('jussara') + 0.15],
  ['yf_1.merle', when('harbour') + 0.1],
  ['marcel.colette', when('marcel')],
  ['thieves.lali', when('brake') + 0.3],
  ['noon.thandi', when('thandi') - 0.35],
  ['wf_1.kamau', when('kamau') - 0.75],
  ['el_1.layla', when('cai_lance') - 0.1],
  ['db_3.noor', when('noor') + 0.2],
  ['sign.prof', when('deal') + 0.15],
  ['home.eldri', when('planet') + 0.3],
  ['walk.eldri', when('steps') + 0.4],
  ['ne_2.sal', when('blue_sal') + 0.15],
  ['ne_3.danae', when('blue_her') + 0.1],
].map(([file, at]) => {
  const [id, who] = file.split('.');
  return {
    file,
    at,
    who: WHO[who],
    text: PIECE[id] ?? told[id]?.[1] ?? lines[id][1],
  };
});
const box =
    '<svg viewBox="0 0 120 120"><rect x="14" y="30" width="92" height="70" rx="4"/><path d="M14 48h92M60 30v70"/><path class="wing" d="M24 24 60 8l36 16"/></svg>',
  dl = r =>
    `<dl>${r.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
const alone = when('card#3');
/** A city, and what the ship took from it. */
const lost = (shot, next, name, what) => [
  when(shot) + 0.12,
  when(next) - 0.05,
  'name',
  `<h2>${name}</h2><p>${what}</p>`,
  0.18,
  0.1,
];
/** The words go first: letter by letter, in no order. */
const eaten = (text, t, from) =>
  [...text]
    .map(
      (c, i) =>
        `<span style="opacity:${c === ' ' || t < from + ((i * 5) % text.length) * 0.085 ? 1 : 0}">${c}</span>`,
    )
    .join('');
const CITIES = [
  ['athens0', 'Athens', 'the light'],
  ['l_thess', 'Thessaloniki', 'the sea'],
  ['l_ser', 'Serres', 'the warmth'],
  ['xanthi0', 'Xanthi', 'every sound'],
  ['hush'],
  ['l_ist', 'Istanbul', 'the horizon'],
  ['l_mos', 'Moscow', 'the time'],
  ['l_tbi', 'Tbilisi', 'every written word'],
  ['dub', 'Dubai', 'the ground'],
  ['mum', 'Mumbai', 'dry land'],
  ['l_sha', 'Shanghai', 'gravity'],
  ['l_tok', 'Tokyo', 'memory'],
  ['l_syd', 'Sydney', 'every direction'],
  ['rio', 'Rio de Janeiro', 'their faces'],
  ['sfo_man', 'San Francisco', 'all distances'],
  ['nyc', 'New York', 'the sky'],
  ['l_lon', 'London', 'all trust'],
  ['l_par', 'Paris', 'each other'],
  ['cap_birds', 'Cape Town', 'the wind'],
  ['nai', 'Nairobi', 'the wild'],
  ['cai', 'Cairo', 'the stars'],
  ['sgt'],
];
export const TITLES = [
  ...CITIES.slice(0, -1).flatMap(([shot, name, what], i) =>
    !name
      ? []
      : [
          shot === 'l_tbi'
            ? [
                when(shot) + 0.12,
                when(CITIES[i + 1][0]) - 0.05,
                'name',
                t =>
                  `<h2>${eaten(name, t, 1.6)}</h2><p>${eaten(what, t, 0.9)}</p>`,
                0.18,
                0.1,
              ]
            : lost(shot, CITIES[i + 1][0], name, what),
        ],
  ),
  [
    when('card#2') + 0.2,
    when('card#2') + 2.3,
    'studio',
    `${box}<h1>Single Take Studios</h1><p>presents</p>`,
    0.3,
    0.3,
  ],
  [
    alone + 0.35,
    alone + 4.45,
    'studio',
    t =>
      `<h1 style="font-size:84px;margin:0">Nobody can hold up the sky</h1><h1 style="font-size:84px;margin:0;opacity:${Math.max(0, Math.min(1, (t - 1.9) / 0.25)).toFixed(2)}">alone</h1>`,
    0.4,
    0.3,
  ],
  [T + 0.05, T + 6 * W, 'hit', '<h2>Three</h2>', 0.06, 0.5],
  [
    M + 0.25,
    M + 7.6,
    'logo',
    '<h1>NYKTOMACHIA</h1><h2>Two couriers. One van. Everybody.</h2><p>The whole story is playable now</p>',
    0.12,
    0.4,
  ],
  [
    M + 2.4,
    M + 7.6,
    'foot',
    '<p>Alpha version. Play it free in your browser.</p><small>github.com/SingleTakeStudios/nyktomachia</small>',
    0.4,
    0.4,
  ],
  [
    M + 7.9,
    M + 14.4,
    'dim',
    dl([
      ['Idea, setting and direction', 'Iordanis Kostelidis'],
      ['Code, design, story, 3D scripts and score', 'Claude Code'],
      ['Voices', 'VoxCPM2 and Kokoro-82M, synthetic voices'],
      [
        'Maps',
        '© OpenStreetMap contributors (ODbL), Microsoft (ODbL), Terrain Tiles',
      ],
      ['People and their motion', 'Microsoft Rocketbox (MIT)'],
      ['Creatures, cars, guns and action clips', 'Quaternius (CC0)'],
      [
        'Earth and sky',
        'NASA, Solar System Scope (CC BY 4.0), ambientCG, Poly Haven (CC0)',
      ],
      [
        'Software and fonts',
        'three.js, Blender, Barlow Condensed, Saira Stencil One',
      ],
      ['Made for', 'Ultimate AI Game Hackathon, Starfield Labs'],
    ]) + '<p style="margin-top:44px">All footage is from the game.</p>',
    0.3,
    0.3,
  ],
];
const boom = (shot, g) => ['explosion', when(shot), g, 0.45, 0.002, 1.2],
  on = (g, ...shots) => shots.map(q => [when(q), g]);
export const NAME = 'Nyktomachia: On Three, story trailer',
  SOUND = {
    songs: [],
    score: ['score.wav', 0.8],
    quiet: [
      'hush',
      'l_ser',
      'l_mos',
      'l_tok',
      'l_syd',
      'rio',
      'sfo_man',
      'l_lon',
      'l_par',
      'card',
      'menu',
      'i_fleet1',
      'fleet',
      'sgt',
      'here',
      'sal',
      'sal_near',
      'hands',
      'hear_lon',
      'hear_par',
      'hear_cap',
      'hear_nai',
      'deal',
      'galaxy',
      'blue_sal',
      'blue_her',
    ],
    level: {
      joke_side: 0.55,
      joke_hud: 0.6,
      joke_wide: 1.2,
      joke_stop: 0.6,
      xanthi0: 0.5,
      cap_birds: 0.6,
      athens0: 0.6,
      nyc: 0.6,
      fallen: 1.1,
      fallen_i: 1,
      march: 0.6,
      steps: 0.6,
    },
    sea: [],
    risers: [
      [when('i_arr1'), 1.4, 0.25],
      [when('fight_a'), 1.6, 0.25],
      [M, 2.4, 0.3],
    ],
    hits: [
      ['crash', when('joke_stop') - 0.12, 0.8, 0.5, 0.002, 0.3],
      ...[
        ['fight_a', 0.7],
        ['lift', 1.1],
        ['fallen_i', 1],
        ['fallen', 1.1],
        ['har_fight', 0.8],
        ['menu', 1.1],
      ].map(a => boom(...a)),
      ['mothership', when('i_arr1'), 0.8, 1, 0.5, 1.5],
      ['mothership', when('nyc#2'), 0.5, 0.7, 0.4, 1.2],
    ],
    braams: [
      ...on(0.45, 'i_arr1', 'i_sun1', 'athens0', 'l_ist', 'nyc#2'),
      ...on(0.5, 'i_sun2', 'fight_a', 'har_fight'),
    ],
    drops: [
      ...on(0.8, 'i_sun2', 'lift', 'fallen', 'menu'),
      [when('warp') + 1.2, 0.7],
    ],
    drums: [],
    takes: Object.fromEntries(
      [
        'comet.prof',
        'bigger.prof',
        'people.radio',
        'speak.iordanis',
        'war.sgt',
        'drop.sal',
        'eight.sal',
        'one.sal',
        'two.sal',
        'london.vinnie',
        'marcel.colette',
        'thieves.lali',
        'noon.thandi',
        'sign.prof',
        'home.eldri',
        'walk.eldri',
      ]
        .map(f => [f, `t3_${f.split('.')[0]}`])
        .concat(
          [['count.sal', 't3_sal']],
          Object.keys(told).map(k => [`${k}.nar`, k]),
        ),
    ),
  };
