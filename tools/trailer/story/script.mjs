// What is heard and written in the second trailer, the story so far, in seconds on the timeline of edit.mjs. The same form as ../script.mjs.
import { readFileSync } from 'node:fs';
import { when } from './edit.mjs';
const json = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), lines = json('../../../src/story/lines.json'), told = json('./narration.json'), WHO = { danae: 'Danae', nikos: 'Nikos', dora: 'Dora', leyla: 'Captain Leyla' };
export const VOICES = [
  ['v3_fri', when('i_earth') + 0.3], ['v_sun', when('i_sun3') + 0.8], ['v3_two', when('card#2') + 0.2],
  ['v2_sky', when('wall') + 1], ['v2_ath', when('athens0') + 0.5], ['v2_the', when('thess1') + 0.25], ['v2_ser', when('serres1') + 0.3], ['v3_xan', when('xanthi0') + 0.3], ['v3_ist', when('ist_fog') + 0.5],
  ['m10_quiet.nikos', when('ask_a') + 0.5], ['m10_next.danae', when('ask_b') + 0.5], ['v3_six', when('shield') + 0.5], ['v2_end', when('king') + 0.2], ['ie_3.nikos', when('ist_q') + 0.1], ['ie_4.leyla', when('ist_a') + 0.1],
].map(([file, at]) => { const [id, who] = file.split('.'); return { file, at, who: WHO[who] ?? '', text: who ? lines[id][1] : told[id]?.[1] ?? 'They put out the sun.' }; });
const M = when('menu'), box = '<svg viewBox="0 0 120 120"><rect x="14" y="30" width="92" height="70" rx="4"/><path d="M14 48h92M60 30v70"/><path class="wing" d="M24 24 60 8l36 16"/></svg>', dl = r => `<dl>${r.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
const hit = (shot, next, text) => [when(shot) + 0.05, when(next) - 0.03, 'hit', `<h2>${text}</h2>`, 0.1, 0.08], city = (shot, next, name) => [when(shot) + 0.25, when(next) - 0.05, 'name', `<h2>${name}</h2>`, 0.18, 0.12];
export const TITLES = [
  [0.2, 2.3, 'studio', `${box}<h1>Single Take Studios</h1><p>presents</p>`, 0.5, 0.35],
  city('i_chora', 'i_boom', 'The island'), hit('i_boom', 'i_over', 'They came for the sun'), hit('i_titan_low', 'i_breach1', 'We came for them'), hit('fallen_i', 'wall', 'And the first one fell'),
  hit('red', 'cyan', 'Fly'), hit('cyan', 'white', 'Faster'), hit('white', 'gate', 'Much faster'),
  city('athens0', 'thess1', 'Athens'), city('thess1', 'serres1', 'Thessaloniki'), city('serres1', 'xanthi0', 'Serres'), city('xanthi0', 'whisper', 'Xanthi'), city('ist_fog', 'fight_a', 'Istanbul'),
  hit('fight_a', 'ist_sky', 'Fight for every city'), hit('race', 'race_front', 'Outrun the swarm'), hit('ist_bridge', 'ist_quay', 'Cross the bridge'), hit('jump', 'fall', 'Jump'),
  hit('inside', 'core', 'Board the motherships'), hit('fallen', 'horns', 'Bring them all down'),
  [M + 0.25, M + 7.6, 'logo', '<h1>NYKTOMACHIA</h1><h2>The story so far: from the island to Istanbul</h2><p>Next stop: Moscow</p>', 0.12, 0.4], [M + 2.4, M + 7.6, 'foot', '<p>Alpha version. Play it free in your browser.</p><small>github.com/SingleTakeStudios/nyktomachia</small>', 0.4, 0.4],
  [M + 7.9, M + 14.4, 'dim', dl([['Idea, setting and direction', 'Iordanis Kostelidis'], ['Code, design, story, 3D scripts and score', 'Claude Code'], ['Voices', 'VoxCPM2 and Kokoro-82M, synthetic voices'], ['Maps', '© OpenStreetMap contributors (ODbL), Microsoft (ODbL), Terrain Tiles'], ['People and their motion', 'Microsoft Rocketbox (MIT)'], ['Creatures, cars, guns and action clips', 'Quaternius (CC0)'], ['Earth and sky', 'NASA, Solar System Scope (CC BY 4.0), ambientCG, Poly Haven (CC0)'], ['Software and fonts', 'three.js, Blender, Barlow Condensed, Saira Stencil One'], ['Made for', 'Ultimate AI Game Hackathon, Starfield Labs']]) + '<p style="margin-top:44px">All footage recorded in the game.</p>', 0.3, 0.3],
];
const boom = (shot, g) => ['explosion', when(shot), g, 0.45, 0.002, 1.2], on = (g, ...shots) => shots.map(q => [when(q), g]);
/** braams, drops: [when, volume]. drums: [from, to, beats a minute, volume]. */
export const NAME = 'Nyktomachia: The Story So Far, alpha trailer', SOUND = {
  songs: [['dread', 0.3, when('i_sun3') + 3.4, 0.7, 1.5, 0.1], ['battle', when('i_chora'), when('wall'), 0.6, 0.005, 0.3, 25.263], ['dread', when('wall') + 0.2, when('dep_drive'), 0.6, 0.8, 0.1, 20], ['battle', when('dep_drive'), when('athens0'), 0.6, 0.005, 0.05], ['titan', when('athens0'), when('whisper'), 0.6, 0.005, 0.02], ['dread', when('ist_fog'), when('fight_a'), 0.75, 0.3, 0.05, 8], ['battle', when('fight_a'), when('ask_a'), 0.6, 0.005, 0.03, 12.632], ['farewell', when('ask_a'), when('shield'), 0.3, 0.8, 0.05], ['battle', when('shield'), when('horns') + 0.4, 0.64, 0.005, 0.5, 25.263], ['farewell', when('horns'), M, 0.6, 0.6, 0.2, 30.97], ['finale', M, M + 14.8, 0.66, 0.005, 1.6]],
  quiet: ['card', 'menu', 'i_earth', 'whisper', 'ask_a', 'ask_b'], level: { wall: 0.8, bow: 0.7, white: 1.2, cutbeam: 1.1, fallen: 1.15, fallen_i: 1.1, i_breach1: 1.1, i_march: 0.7 },
  sea: [[when('i_isle'), 2.6, 0.3, 0.2, 0.3], [when('wall'), 6, 0.25, 0.6, 0.4], [when('beacon'), 4.4, 0.3, 0.5, 0.5], [when('ist_q'), 6, 0.3, 0.3, 0.6]], risers: [[when('i_arr1'), 1.6, 0.25], [when('i_sun3'), 2.4, 0.3], [when('i_chora'), 2.2, 0.32], [when('dep_drive'), 1, 0.22], [when('athens0'), 1.8, 0.28], [when('fight_a'), 2.2, 0.34], [when('shield'), 2.4, 0.36], [when('fallen'), 2.4, 0.3], [M, 2.2, 0.35]],
  hits: [...[['i_chora', 0.8], ['fallen_i', 0.9], ['fight_a', 0.8], ['shield', 0.8], ['fallen', 1.1], ['menu', 1.15]].map(a => boom(...a)), ['mothership', when('i_arr1'), 0.8, 1, 0.5, 1.5], ['mothership', when('ist_fog'), 0.5, 0.8, 0.5, 1.5], ['arc', when('bow') + 0.75, 0.8, 0.5, 0.002, 0.3]],
  braams: [[when('i_sun3') + 0.1, 0.5], ...on(0.42, 'i_arr1', 'i_sun1', 'thess1', 'serres1', 'xanthi0', 'cutbeam'), ...on(0.55, 'i_chora', 'athens0', 'ist_fog', 'fight_a', 'shield', 'fallen', 'fallen_i', 'menu')],
  drops: on(0.8, 'i_sun3', 'ist_fog', 'ask_a', 'fallen', 'menu'),
  drums: [[when('i_chora'), when('wall'), 152, 0.34], [when('red'), when('athens0'), 152, 0.3], [when('fight_a'), when('ask_a'), 152, 0.34], [when('shield'), when('fallen'), 152, 0.42]],
  takes: { v_sun: 'v_sun.3', v2_sky: 'v2_sky.2', v2_ath: 'v2_ath.1', v2_the: 'v2_the.3', v2_ser: 'v2_ser.3', v2_end: 'v2_end.1', v3_fri: 'v3_fri.2', v3_two: 'v_army.1', v3_xan: 'v3_xan.0', v3_ist: 'v3_ist.2', v3_six: 'v3_six.0' },
};
