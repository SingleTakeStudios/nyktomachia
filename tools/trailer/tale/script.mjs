// What is heard and written in the story trailer, in seconds on the timeline of edit.mjs. The same form as ../script.mjs. Every voice is a line of the game; `takes` are pieces of longer ones.
import { readFileSync } from 'node:fs';
import { BEAT, when } from './edit.mjs';
const lines = JSON.parse(readFileSync(new URL('../../../src/story/lines.json', import.meta.url), 'utf8'));
const WHO = { danae: 'Danae', nikos: 'Nikos', eldri: 'Eldri', layla: 'Layla', regent: 'The Regent', envoy: 'United Nations', nar: '' }, M = when('menu'), AGAIN = when('par_lamps'), LAST = when('har_fight'), W = BEAT.war;
/** The pieces: what is left of the line. */
const PIECE = { pb_2: 'We never did buy a...', counted: 'We were sent to count you. We counted. We saw you carry your old ones through the snow. We saw you sing to your small ones, for no reason. So we wrote home: this world is empty.', right: 'The empty world is ours by right. You are content.', walk: 'That is where they live who sent the ships. And that is where I learned to walk.', free: "I'll leave a line free. You can tell me what it's called when you come back.", boat: 'Two more years, and we can buy the boat. For real.' };
export const VOICES = [
  ['in_both.nar', 0.6], ['m1_talk.nikos', when('i_nikos') + 0.25], ['m1_talk2.danae', when('i_danae') + 0.05],
  ['un_2.envoy', when('envoy') + 0.15], ['un_5.nikos', when('when') + 0.2],
  ['p1_way.nikos', when('talk') + 0.3], ['p1_way2.danae', when('lock') - 0.1], ['pb_2.nikos', when('lock_him') + 0.35], ['pb_3.nar', when('alone') + 0.6],
  ['counted.eldri', when('counted') + 0.5], ['right.regent', when('rings') + 0.3],
  ['pc_2.danae', when('late') + 0.6], ['pc_3.nikos', when('late_him') + 0.2],
  ['walk.eldri', when('road') + 0.2], ['free.layla', when('galaxy') + 0.2], ['ob_eldri.eldri', when('march') + 0.3],
  ['boat.nikos', when('i_van_coast#2') + 0.1], ['os_2.danae', when('card#4') + 0.4],
  ['oa_road.regent', when('way') + 0.15], ['oa_road2.nikos', when('way') + 8.5],
].map(([file, at]) => { const [id, who] = file.split('.'); return { file, at, who: WHO[who], text: PIECE[id] ?? lines[id][1] }; });
const box = '<svg viewBox="0 0 120 120"><rect x="14" y="30" width="92" height="70" rx="4"/><path d="M14 48h92M60 30v70"/><path class="wing" d="M24 24 60 8l36 16"/></svg>', dl = r => `<dl>${r.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
const hit = (shot, next, text) => [when(shot) + 0.05, when(next) - 0.03, 'hit', `<h2>${text}</h2>`, 0.1, 0.08], black = (card, len, text) => [when(card) + 0.35, when(card) + len, 'studio', `<h1 style="font-size:84px;margin:0">${text}</h1>`, 0.4, 0.4];
export const TITLES = [
  [when('card') + 0.2, when('card') + 2.4, 'studio', `${box}<h1>Single Take Studios</h1><p>presents</p>`, 0.3, 0.3],
  black('card#2', 2.8, 'They took each other.'), black('card#3', 2.5, 'Somebody read the letter.'),
  hit('par_lamps', 'syd_fire', 'Light by light'), hit('lon_bell', 'mum_train', 'City by city'), hit('fallen', 'talk', 'Ship after ship'), hit('fallen#2', 'road', 'They gave it all back'),
  hit('har_fight', 'whistle', 'Four light years'), hit('fac_fight', 'space', 'From home'), hit('cap_fight', 'i_van_coast#2', 'One last delivery'),
  [M + 0.25, M + 7.6, 'logo', '<h1>NYKTOMACHIA</h1><h2>They took everything. Two couriers are bringing it back.</h2><p>The whole story is playable now</p>', 0.12, 0.4], [M + 2.4, M + 7.6, 'foot', '<p>Alpha version. Play it free in your browser.</p><small>github.com/SingleTakeStudios/nyktomachia</small>', 0.4, 0.4],
  [M + 7.9, M + 14.4, 'dim', dl([['Idea, setting and direction', 'Iordanis Kostelidis'], ['Code, design, story, 3D scripts and score', 'Claude Code'], ['Voices', 'VoxCPM2 and Kokoro-82M, synthetic voices'], ['Maps', '© OpenStreetMap contributors (ODbL), Microsoft (ODbL), Terrain Tiles'], ['People and their motion', 'Microsoft Rocketbox (MIT)'], ['Creatures, cars, guns and action clips', 'Quaternius (CC0)'], ['Earth and sky', 'NASA, Solar System Scope (CC BY 4.0), ambientCG, Poly Haven (CC0)'], ['Software and fonts', 'three.js, Blender, Barlow Condensed, Saira Stencil One'], ['Made for', 'Ultimate AI Game Hackathon, Starfield Labs']]) + '<p style="margin-top:44px">All footage and all lines are from the game.</p>', 0.3, 0.3],
];
const boom = (shot, g) => ['explosion', when(shot), g, 0.45, 0.002, 1.2], on = (g, ...shots) => shots.map(q => [when(q), g]);
export const NAME = 'Nyktomachia, story trailer', SOUND = {
  songs: [['farewell', 0, when('i_arr1') + 0.2, 0.5, 0.6, 0.3], ['dread', when('i_arr1'), when('fight_a'), 0.6, 0.3, 0.1], ['battle', when('fight_a'), when('talk'), 0.6, 0.005, 0.1, 25.263], ['farewell', when('talk'), when('par_wall'), 0.45, 0.5, 0.05, 30.97],
    ['dread', when('counted') - 0.6, when('tower#2'), 0.5, 1, 0.4, 20], ['farewell', when('tower#2') - 0.2, AGAIN, 0.6, 0.6, 0.1, 30.97], ['battle', AGAIN, when('road') + 0.3, 0.6, 0.005, 0.5, 12.632], ['farewell', when('road'), when('earth_up') + 0.2, 0.5, 0.6, 0.3], ['titan', when('earth_up'), LAST, 0.5, 0.2, 0.1], ['battle', LAST, when('i_van_coast#2'), 0.62, 0.005, 0.1, 25.263], ['farewell', when('i_van_coast#2'), when('card#4') + 0.2, 0.5, 0.3, 0.3], ['finale', M, M + 14.8, 0.66, 0.005, 1.6]],
  quiet: ['card', 'menu', 'i_danae', 'i_nikos', 'i_couple', 'envoy', 'when', 'talk', 'lock', 'lock_him', 'alone', 'counted', 'late', 'late_him', 'hold', 'road', 'galaxy'], level: { i_isle: 0.6, i_van_town: 0.6, i_van_coast: 0.6, fallen: 1.1, fallen_i: 0.9, rings: 0.4, queue: 0.4, march: 0.5, way: 0.5, athens0: 0.6, nyc: 0.6 },
  sea: [[0, 2.6, 0.3, 0.5, 0.4], [when('i_van_coast'), 3.2, 0.2, 0.3, 0.3], [when('i_van_coast#2'), 5, 0.3, 0.5, 1.5]],
  risers: [[when('i_arr1'), 1.4, 0.25], [when('i_sun2') + 1.6, 2, 0.3], [when('fight_a'), 1.8, 0.3], [when('par_wall') + 0.6, 1.8, 0.3], [AGAIN, 2, 0.32], [when('fallen#2'), 2, 0.3], [when('warp') + 1.2, 1.6, 0.3], [LAST, 2, 0.34], [M, 2.4, 0.4]],
  hits: [...[['fight_a', 0.8], ['fallen', 1], ['par_lamps', 0.8], ['fallen#2', 1.1], ['har_fight', 0.8], ['cap_fight', 0.7], ['menu', 1.15]].map(a => boom(...a)), ['explosion', when('hit') + 2.4, 1, 0.7, 0.002, 1], ['mothership', when('i_arr1'), 0.8, 1, 0.5, 1.5], ['mothership', when('rings'), 0.3, 0.7, 0.4, 1.2]],
  braams: [...on(0.45, 'i_arr1', 'i_sun1', 'athens0', 'world_map', 'tower', 'nyc', 'tok', 'rings', 'planet'), ...on(0.55, 'i_sun2', 'world_map#2', 'fight_a', 'card#3', 'par_lamps', 'fallen#2', 'har_fight', 'menu')],
  drops: [...on(0.8, 'i_sun2', 'par_wall', 'fallen#2', 'menu'), [when('warp') + 1.2, 0.8]],
  drums: [[when('fight_a'), when('fallen'), 152, 0.32], [AGAIN, when('fallen#2'), 152, 0.34], [LAST, when('i_van_coast#2'), 152, 0.4]],
  takes: { 'counted.eldri': 't_counted', 'right.regent': 't_right', 'walk.eldri': 't_walk', 'free.layla': 't_free', 'boat.nikos': 't_boat' },
};
