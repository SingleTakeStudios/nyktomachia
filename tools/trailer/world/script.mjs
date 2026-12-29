// What is heard and written in the fourth trailer, in seconds on the timeline of edit.mjs. The same form as ../script.mjs.
import { readFileSync } from 'node:fs';
import { BEAT, when } from './edit.mjs';
const json = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), lines = json('../../../src/story/lines.json'), told = json('./narration.json');
const WHO = { danae: 'Danae', nikos: 'Nikos', ome: 'Ome', vera: 'Vera', haru: 'Haru', sal: 'Sal', eldri: 'Eldri' }, M = when('menu'), W = BEAT.war, WAR = when('mos_fight');
export const VOICES = [
  ['qo_3.danae', when('parcel') + 0.35], ['qo_4.ome', when('ome') + 0.15],
  ['w_friday', when('i_isle') + 0.4], ['w_cage', when('i_sun1') + 0.6], ['w_took', when('athens0') + 0.4],
  ['k1_hello.vera', when('mos_vera') + 0.1], ['j1_hello.haru', when('tok_haru') + 0.05], ['n1_hello.sal', when('nyc_sal') + 0.2], ['w_paris', when('par_wall') + 0.05],
  ['fear.eldri', when('eldri') + 1.9], ['w_people', when('mercy') + 0.3], ['wv_5.eldri', when('elephants') + 0.35], ['w_back', WAR + 0.3],
  ['w_address', when('galaxy') + 1.4], ['ee_5.nikos', when('galaxy_him') + 0.6], ['vt_5.nikos', when('out') + 0.3],
  ['zo_2.eldri', when('march') - 0.35], ['zo_3.nikos', when('belts_him') + 0.4], ['oo_3.nikos', when('queue_him') + 0.4], ['w_empire', when('rings') + 0.9], ['w_sign', when('lanterns') + 1],
  ['gc_2.danae', when('brake') + 0.3],
].map(([file, at]) => { const [id, who] = file.split('.'); return { file, at, who: WHO[who] ?? '', text: id === 'fear' ? 'Do not be afraid. We have been afraid long enough for everyone.' : who ? lines[id][1] : told[id][1] }; });
const box = '<svg viewBox="0 0 120 120"><rect x="14" y="30" width="92" height="70" rx="4"/><path d="M14 48h92M60 30v70"/><path class="wing" d="M24 24 60 8l36 16"/></svg>', dl = r => `<dl>${r.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
const hit = (shot, next, text) => [when(shot) + 0.05, when(next) - 0.03, 'hit', `<h2>${text}</h2>`, 0.1, 0.08];
/** A city, and what the ship took from it. */
const lost = (shot, next, name, what) => [when(shot) + 0.15, when(next) - 0.05, 'name', `<h2>${name}</h2><p>${what}</p>`, 0.18, 0.1];
export const TITLES = [
  [when('card') + 0.3, when('card') + 2.6, 'studio', '<h1 style="font-size:84px;margin:0">Quite a few parcels earlier</h1>', 0.3, 0.3],
  [when('card#2') + 0.15, when('card#2') + 2.2, 'studio', `${box}<h1>Single Take Studios</h1><p>presents</p>`, 0.3, 0.3],
  hit('i_chora', 'i_titan_low', 'Two couriers'), hit('i_titan_low', 'i_jet_laser', 'Against an armada'), hit('fallen_i', 'athens0', 'And the first one fell'),
  lost('athens0', 'thess1', 'Athens', 'the light'), lost('thess1', 'serres1', 'Thessaloniki', 'the sea'), lost('serres1', 'xanthi0', 'Serres', 'the warmth'), lost('xanthi0', 'ist_fog', 'Xanthi', 'every sound'), lost('ist_fog', 'mos_snow', 'Istanbul', 'the horizon'), lost('mos_snow', 'mos_vera', 'Moscow', 'the time'), lost('tbi', 'dub', 'Tbilisi', 'every written word'), lost('dub', 'mum', 'Dubai', 'the ground'), lost('mum', 'sha', 'Mumbai', 'dry land'), lost('sha', 'tok', 'Shanghai', 'gravity'), lost('tok', 'tok_haru', 'Tokyo', 'memory'), lost('syd', 'rio', 'Sydney', 'every direction'), lost('rio', 'sfo_man', 'Rio de Janeiro', 'their faces'),
  lost('sfo_man', 'nyc', 'San Francisco', 'all distances'), lost('nyc', 'nyc_sal', 'New York', 'the sky'), lost('lon', 'par', 'London', 'all trust'), lost('par', 'par_wall', 'Paris', 'each other'), lost('cap_birds', 'nai', 'Cape Town', 'the wind'), lost('nai', 'cai', 'Nairobi', 'the wild'), lost('cai', 'ice', 'Cairo', 'the stars'), lost('ice', 'eldri', 'Antarctica', 'nothing. Somebody was already there.'),
  hit('syd_arch', 'fly_syd', 'Light up the harbour'), hit('sfo_step', 'nyc_heave', 'Bring back the bridge'), hit('nyc_heave', 'lon_ring', 'Lift the sky'), hit('lon_ring', 'par_fight', 'Ring the bell'), hit('par_lamps', 'nai_run', 'Find each other'), hit('nai_run', 'cai_lance', 'Run with the herd'), hit('fallen', 'galaxy', 'Give it all back'),
  hit('har_fight', 'fac_fight', 'One van'), hit('fac_fight', 'cap_fight', 'Two couriers'), hit('cap_fight', 'lanterns', 'Against an empire'),
  [M + 0.25, M + 7.6, 'logo', '<h1>NYKTOMACHIA</h1><h2>Twenty cities. Two worlds. One van.</h2><p>The whole story is playable now</p>', 0.12, 0.4], [M + 2.4, M + 7.6, 'foot', '<p>Alpha version. Play it free in your browser.</p><small>github.com/SingleTakeStudios/nyktomachia</small>', 0.4, 0.4],
  [M + 7.9, M + 14.4, 'dim', dl([['Idea, setting and direction', 'Iordanis Kostelidis'], ['Code, design, story, 3D scripts and score', 'Claude Code'], ['Voices', 'VoxCPM2 and Kokoro-82M, synthetic voices'], ['Maps', '© OpenStreetMap contributors (ODbL), Microsoft (ODbL), Terrain Tiles'], ['People and their motion', 'Microsoft Rocketbox (MIT)'], ['Creatures, cars, guns and action clips', 'Quaternius (CC0)'], ['Earth and sky', 'NASA, Solar System Scope (CC BY 4.0), ambientCG, Poly Haven (CC0)'], ['Software and fonts', 'three.js, Blender, Barlow Condensed, Saira Stencil One'], ['Made for', 'Ultimate AI Game Hackathon, Starfield Labs']]) + '<p style="margin-top:44px">All footage recorded in the game.</p>', 0.3, 0.3],
];
const boom = (shot, g) => ['explosion', when(shot), g, 0.45, 0.002, 1.2], on = (g, ...shots) => shots.map(q => [when(q), g]);
export const NAME = 'Nyktomachia: Round the World, alpha trailer', SOUND = {
  songs: [['dread', 0, when('card') + 0.3, 0.55, 1, 0.3, 20], ['farewell', when('i_isle'), when('i_arr1'), 0.5, 0.3, 0.2], ['dread', when('i_arr1'), when('i_chora'), 0.7, 0.3, 0.1], ['battle', when('i_chora'), when('athens0'), 0.6, 0.005, 0.05, 25.263], ['titan', when('athens0'), when('ice'), 0.5, 0.005, 0.5], ['farewell', when('ice') - 0.2, WAR, 0.5, 0.6, 0.2, 30.97], ['battle', WAR, when('galaxy') + 0.3, 0.62, 0.005, 0.5, 12.632], ['farewell', when('galaxy'), when('earth_up'), 0.5, 0.6, 0.2],
    ['dread', when('earth_up'), when('belts'), 0.7, 0.2, 0.4, 30], ['stealth', when('belts'), when('har_fight'), 0.5, 0.4, 0.1], ['battle', when('har_fight'), when('lanterns'), 0.62, 0.005, 0.3, 25.263], ['farewell', when('lanterns'), M, 0.5, 0.3, 0.1, 30.97], ['finale', M, M + 14.8, 0.66, 0.005, 1.6]],
  quiet: ['card', 'menu', 'parcel', 'ome', 'mos_vera', 'tok_haru', 'nyc_sal', 'galaxy_him', 'belts_him', 'queue_him', 'eldri_near'], level: { i_isle: 0.6, i_van_town: 0.6, fallen: 1.15, fallen_i: 1.1, two_suns: 0.6, rings: 0.6, brake: 0.6 },
  sea: [[when('two_suns'), 3.6, 0.2, 0.6, 0.3], [when('i_isle'), 2.7, 0.3, 0.3, 0.3], [when('mum'), 2.1, 0.4, 0.2, 0.3], [when('mum_train'), 2, 0.35, 0.1, 0.3], [when('lanterns'), 6.2, 0.2, 0.6, 0.6]],
  risers: [[when('i_arr1'), 1.4, 0.25], [when('i_sun3'), 2, 0.3], [when('i_chora'), 2, 0.32], [when('athens0'), 1.8, 0.28], [WAR, 2, 0.32], [when('fallen'), 2.4, 0.3], [when('warp') + 1.4, 1.8, 0.3], [when('har_fight'), 2, 0.34], [M, 3, 0.4]],
  hits: [...[['i_chora', 0.8], ['fallen_i', 0.9], ['mos_fight', 0.8], ['fallen', 1.1], ['har_fight', 0.8], ['menu', 1.15]].map(a => boom(...a)), ['explosion', when('hit') + 2.75, 1, 0.7, 0.002, 1], ['mothership', when('i_arr1'), 0.8, 1, 0.5, 1.5], ['mothership', when('ice') + 1, 0.3, 0.7, 0.8, 1.2], ['skid', when('card#4') + 0.02, 0.7, 0.75, 0.005, 0.1], ['crash', when('card#4') + 0.35, 0.9, 0.6, 0.002, 0.3]],
  braams: [...on(0.42, 'i_arr1', 'i_sun1', 'thess1', 'serres1', 'xanthi0', 'ist_fog', 'mos_snow', 'tbi', 'dub', 'mum', 'sha', 'tok', 'syd', 'rio', 'sfo_man', 'nyc', 'lon', 'par', 'cap_birds', 'nai'), ...on(0.55, 'i_sun3', 'i_chora', 'athens0', 'cai', 'mos_fight', 'cai_lance', 'fallen', 'planet', 'har_fight', 'menu')],
  drops: [...on(0.8, 'i_sun3', 'fallen', 'menu', 'galaxy'), [when('warp') + 1.4, 0.8]],
  drums: [[when('i_chora'), when('athens0'), 152, 0.32], [WAR, when('fallen'), 152, 0.36], [when('har_fight'), when('lanterns'), 152, 0.4]],
  takes: { w_friday: 'w_friday.1', w_cage: 'w_cage.1', w_took: 'w_took.3', w_paris: 'w_paris.1', w_people: 'w_people.0', w_back: 'w_back.3', w_address: 'w_address.3', w_empire: 'w_empire.0', w_sign: 'w_sign.2', 'fear.eldri': 'fear' },
};
