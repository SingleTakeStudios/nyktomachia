// What is heard and written in the third trailer, in seconds on the timeline of edit.mjs. The same form as ../script.mjs.
import { readFileSync } from 'node:fs';
import { BEAT, when } from './edit.mjs';
const json = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), lines = json('../../../src/story/lines.json'), told = { ...json('../story/narration.json'), ...json('./narration.json') }, WHO = { danae: 'Danae', nikos: 'Nikos' };
const M = when('menu'), W = BEAT.war, ASIA = when('card#3'), SOUTH = when('card#4'), USA = when('card#5'), EUROPE = when('card#6'), AFRICA = when('card#7'), VISIT = when('card#8'), LAST = when('card#9');
export const VOICES = [
  ['v_player1.nikos', 0.55], ['v_player2.danae', when('joke_stop') + 0.55],
  ['v3_fri', when('i_earth') + 0.3], ['v_sun', when('i_sun3') + 0.8], ['v3_two', when('card#2') + 0.2],
  ['v2_ath', when('athens0') + 0.5], ['v2_the', when('thess1') + 0.25], ['v2_ser', when('serres1') + 0.3], ['v3_xan', when('xanthi0') + 0.3], ['v3_ist', when('ist_fog') + 0.5], ['v3_six', when('shield') + 0.5],
  ['v4_asia', ASIA + 0.25], ['v4_south', SOUTH + 0.2], ['v4_usa', USA + 0.2], ['v4_eur', EUROPE + 0.2], ['v4_afr', AFRICA + 0.15], ['v4_visit', VISIT + 0.6], ['v4_chair', LAST + 0.5],
].map(([file, at]) => { const [id, who] = file.split('.'); return { file, at, who: WHO[who] ?? '', text: who ? lines[id][1] : told[id]?.[1] ?? 'They put out the sun.' }; });
const box = '<svg viewBox="0 0 120 120"><rect x="14" y="30" width="92" height="70" rx="4"/><path d="M14 48h92M60 30v70"/><path class="wing" d="M24 24 60 8l36 16"/></svg>', dl = r => `<dl>${r.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
const hit = (shot, next, text) => [when(shot) + 0.05, when(next) - 0.03, 'hit', `<h2>${text}</h2>`, 0.1, 0.08], city = (shot, next, name) => [when(shot) + 0.25, when(next) - 0.05, 'name', `<h2>${name}</h2>`, 0.18, 0.12];
/** The cities to come. The names stay words: nothing of them has been built, so nothing is shown. After four beats for the narrator every city gets two. */
const PLAN = [[ASIA, 'Asia', ['Moscow', 'Tbilisi', 'Dubai', 'Mumbai', 'Shanghai', 'Tokyo']], [SOUTH, 'The south', ['Sydney', 'Antarctica']], [USA, 'America', ['Rio de Janeiro', 'San Francisco', 'New York']], [EUROPE, 'Europe', ['London', 'Paris']], [AFRICA, 'Africa', ['Cape Town', 'Nairobi', 'Cairo']]];
const TOLL = PLAN.flatMap(([t, , names]) => names.map((name, i) => [t + (4 + i * 2) * W, name]));
export const TITLES = [
  [when('card') + 0.3, when('card') + 2.5, 'studio', `${box}<h1>Single Take Studios</h1><p>presents</p>`, 0.3, 0.35],
  city('i_chora', 'i_titan_low', 'The island'), hit('i_titan_low', 'i_breach1', 'They came for the sun'), hit('fallen_i', 'dep_off', 'We came for them'), hit('red', 'cyan', 'Fly'), hit('cyan', 'white', 'Faster'), hit('white', 'athens0', 'Much faster'),
  city('athens0', 'thess1', 'Athens'), city('thess1', 'serres1', 'Thessaloniki'), city('serres1', 'xanthi0', 'Serres'), city('xanthi0', 'whisper', 'Xanthi'), city('ist_fog', 'fight_a', 'Istanbul'),
  hit('fight_a', 'ist_sky', 'Fight for every city'), hit('race', 'ist_bridge', 'Outrun the swarm'), hit('jump', 'fall', 'Jump'), hit('fallen', 'card#3', 'Bring them all down'),
  ...TOLL.map(([t, name]) => [t, t + 2 * W - 0.03, 'big', `<h2 style="font-size:230px">${name}</h2>`, 0.04, 0.05]),
  ...PLAN.flatMap(([t, where, names]) => [[t + 0.1, t + 4 * W - 0.03, 'big', `<h2 style="font-size:230px;color:#ff7a2f">${where}</h2>`, 0.15, 0.05], [t + (t === AFRICA ? 6 : 4) * W, t + (4 + names.length * 2) * W - 0.03, 'foot', '<small>Planned cities, not in the game yet</small>', 0.1, 0.05]]),
  [VISIT + 2.9, VISIT + 4.9, 'big', '<h2 style="font-size:190px;color:#c65cff">Their planet</h2>', 0.5, 0.15],
  [M + 0.25, M + 7.6, 'logo', '<h1>NYKTOMACHIA</h1><h2>The night has come for us</h2><p>Playable now: from the island to Istanbul</p>', 0.12, 0.4], [M + 2.4, M + 7.6, 'foot', '<p>Alpha version. Play it free in your browser.</p><small>github.com/SingleTakeStudios/nyktomachia</small>', 0.4, 0.4],
  [M + 7.9, M + 14.4, 'dim', dl([['Idea, setting and direction', 'Iordanis Kostelidis'], ['Code, design, story, 3D scripts and score', 'Claude Code'], ['Voices', 'VoxCPM2 and Kokoro-82M, synthetic voices'], ['Maps', '© OpenStreetMap contributors (ODbL), Microsoft (ODbL), Terrain Tiles'], ['People and their motion', 'Microsoft Rocketbox (MIT)'], ['Creatures, cars, guns and action clips', 'Quaternius (CC0)'], ['Earth and sky', 'NASA, Solar System Scope (CC BY 4.0), ambientCG, Poly Haven (CC0)'], ['Software and fonts', 'three.js, Blender, Barlow Condensed, Saira Stencil One'], ['Made for', 'Ultimate AI Game Hackathon, Starfield Labs']]) + '<p style="margin-top:44px">All footage recorded in the game.</p>', 0.3, 0.3],
];
const boom = (shot, g) => ['explosion', when(shot), g, 0.45, 0.002, 1.2], on = (g, ...shots) => shots.map(q => [when(q), g]);
export const NAME = 'Nyktomachia: Find the Brakes, alpha trailer', SOUND = {
  songs: [['farewell', 0, when('joke_wide') + 2.1, 0.2, 0.6, 0.05], ['dread', when('i_earth'), when('i_sun3') + 3.4, 0.7, 1, 0.1], ['battle', when('i_chora'), when('athens0'), 0.6, 0.005, 0.05], ['titan', when('athens0'), when('whisper'), 0.6, 0.005, 0.02], ['dread', when('ist_fog'), when('fight_a'), 0.75, 0.3, 0.05, 8], ['battle', when('fight_a'), ASIA, 0.62, 0.005, 0.3, 12.632], ['titan', ASIA, VISIT, 0.5, 0.01, 0.1], ['dread', VISIT, M, 0.6, 0.4, 0.1, 20], ['finale', M, M + 14.8, 0.66, 0.005, 1.6]],
  quiet: ['card', 'menu', 'i_earth', 'whisper'], level: { joke_side: 0.55, joke_hud: 0.6, joke_wide: 1.2, joke_stop: 0.6, white: 1.2, fallen: 1.15, fallen_i: 1.1, i_breach1: 1.1, i_march: 0.7 },
  sea: [], risers: [[when('i_arr1'), 1.6, 0.25], [when('i_sun3'), 2.4, 0.3], [when('i_chora'), 2.2, 0.32], [when('athens0'), 1.8, 0.28], [when('fight_a'), 2.2, 0.34], [when('fallen'), 2.4, 0.3], [USA, 1.2, 0.2], [AFRICA, 1.2, 0.25], [M, 2.4, 0.35]],
  hits: [...[['i_chora', 0.8], ['fallen_i', 0.9], ['fight_a', 0.8], ['fallen', 1.1], ['menu', 1.15]].map(a => boom(...a)), ['mothership', when('i_arr1'), 0.8, 1, 0.5, 1.5], ['mothership', when('ist_fog'), 0.5, 0.8, 0.5, 1.5], ['crash', when('joke_stop') - 0.12, 0.8, 0.5, 0.002, 0.3], ['skid', LAST + 4.6, 0.6, 0.7, 0.01, 0.1], ['crash', LAST + 5.2, 1, 0.6, 0.002, 0.3]],
  braams: [[when('i_sun3') + 0.1, 0.5], ...on(0.42, 'i_arr1', 'i_sun1', 'thess1', 'serres1', 'xanthi0'), ...on(0.55, 'i_chora', 'athens0', 'ist_fog', 'fight_a', 'shield', 'fallen', 'menu'), ...[ASIA, SOUTH, USA, EUROPE, AFRICA, VISIT + 2.9].map(t => [t, 0.5])],
  drops: [...on(0.8, 'i_sun3', 'ist_fog', 'fallen', 'menu'), [VISIT, 0.8]],
  drums: [[when('i_chora'), when('athens0'), 152, 0.32], [when('fight_a'), when('fallen'), 152, 0.36], ...PLAN.map(([t, , n]) => [t + 4 * W, t + (4 + n.length * 2) * W, 76, 0.5])],
  takes: { v_sun: 'v_sun.3', v2_ath: 'v2_ath.1', v2_the: 'v2_the.3', v2_ser: 'v2_ser.3', v3_fri: 'v3_fri.2', v3_two: 'v_army.1', v3_xan: 'v3_xan.0', v3_ist: 'v3_ist.2', v3_six: 'v3_six.0', v4_asia: 'v4_asia.2', v4_usa: 'v4_usa.1', v4_south: 'v4_south.1', v4_eur: 'v4_eur.2', v4_afr: 'v4_afr.0', v4_visit: 'v4_visit.1', v4_chair: 'v4_chair.1' },
};
