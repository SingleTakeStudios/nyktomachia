// What is heard and what is written on screen, in seconds on the timeline of edit.mjs.
import { readFileSync } from 'node:fs';
import { when } from './edit.mjs';
const lines = JSON.parse(readFileSync(new URL('../../src/story/lines.json', import.meta.url), 'utf8')), WHO = { nar: '', danae: 'Danae', nikos: 'Nikos', sgt: 'Sgt. Drakos', civ_f: 'Customer' };
/** Lines from the game keep the moment the game spoke them; v_ lines are new narration. */
export const VOICES = [
  ['in_earth.nar', when('earth') + 0.02], ['in_isle.nar', when('isle') + 0.02], ['v_couriers', when('van_town') + 0.1, 'Danae and Nikos deliver the parcels. All of them. Mostly in one piece.'],
  ['m3_hum.nikos', when('crate_front') + 0.4], ['v_nosender', when('crate') + 0.4, 'Then came one, with no sender.'], ['m3_sky.nikos', when('arr0') + 0.7], ['v_sun', when('sun3') + 0.9, 'They put out the sun.'],
  ['v_army', when('card#2') + 0.25, 'The army was running out of soldiers. So it hired two couriers.'], ['tr_1.sgt', when('drill') + 0.02], ['tr_2.danae', when('parking') + 0.12],
  ['m7_titan.nikos', when('titan') + 0.3], ['m8_start.nikos', when('wheel') + 0.1], ['m8_love.danae', when('wheel_beam') + 0.3], ['v_island', when('breach0') + 1, 'One island. Two heroes. And a night that will not end.'], ['v_title2', when('menu') + 1.7, ''], ['n_f.civ_f', when('waiting') + 0.02],
].map(([file, at, text]) => { const [id, who] = file.split('.'); return { file, at, who: WHO[who] ?? '', text: text ?? lines[id][1] }; });
const M = when('menu'), box = '<svg viewBox="0 0 120 120"><rect x="14" y="30" width="92" height="70" rx="4"/><path d="M14 48h92M60 30v70"/><path class="wing" d="M24 24 60 8l36 16"/></svg>', dl = r => `<dl>${r.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
/** [from, to, class, html, fade in, fade out] */
export const TITLES = [
  [0.25, 3.1, 'studio', `${box}<h1>Single Take Studios</h1><p>presents</p>`, 0.6, 0.4],
  [when('isle') + 1.2, when('isle') + 7.6, 'name', '<h2>Thalassini</h2><p>10 × 10 km. Fifteen towns. One delivery company.</p>', 0.5, 0.4],
  [when('danae') + 0.1, when('nikos') - 0.05, 'name', '<h2>Danae</h2><p>Drives fast, aims faster.</p>', 0.18, 0.12], [when('nikos') + 0.1, when('van_town') - 0.05, 'name', '<h2>Nikos</h2><p>Denies the wheel incident.</p>', 0.18, 0.12],
  [when('sun1') + 0.5, when('sun3') - 0.3, 'big', '<h2>They came for the sun</h2>', 0.7, 0.6], [when('card#2'), when('march') + 0.6, 'big', '<h2>Six months later</h2>', 0.2, 0.4],
  [when('boom') + 0.05, when('squad') - 0.03, 'hit', '<h2>Fight together</h2>', 0.1, 0.08], [when('coupe') + 0.03, when('spire') - 0.03, 'hit', '<h2>Take any car you find</h2>', 0.1, 0.08], [when('over') + 0.05, when('titan') - 0.03, 'hit', '<h2>Trigger Overdrive</h2>', 0.1, 0.08],
  [when('jet_side') + 0.05, when('jet_laser') - 0.03, 'hit', '<h2>Then take the sky</h2>', 0.1, 0.08],
  [M + 0.25, M + 8, 'logo', '<h1>NYKTOMACHIA</h1><h2>Chapter 1: The Island</h2><p>The night has come for us.</p>', 0.12, 0.5], [M + 3.6, M + 8, 'foot', '<p>Play it free in your browser</p><small>github.com/SingleTakeStudios/nyktomachia</small>', 0.5, 0.5],
  [M + 8.3, M + 12.4, 'dim', '<h2>Single Take Studios</h2><p>English and Greek voices, menus and subtitles</p>' + dl([['Idea, setting and direction', 'Iordanis Kostelidis'], ['Code, design, story, 3D scripts and score', 'Claude Code'], ['Voices', 'VoxCPM2 and Kokoro-82M, synthetic voices'], ['Made for', 'Ultimate AI Game Hackathon, Starfield Labs']]), 0.4, 0.3],
  [M + 12.6, M + 18.4, 'dim', dl([['People and their motion', 'Microsoft Rocketbox (MIT)'], ['Creatures, cars, guns and action clips', 'Quaternius (CC0)'], ['Motorcycle', 'Poly by Google, via Poly Pizza (CC BY 3.0), rescaled'], ['Leaves and bark', 'ambientCG, Poly Haven (CC0)'], ['Earth', 'NASA Earth Observatory'], ['Clouds', 'Solar System Scope (CC BY 4.0), greyscale'], ['Software', 'three.js, meshoptimizer, Blender'], ['Fonts', 'Barlow Condensed, Saira Stencil One (OFL)']]), 0.3, 0.3],
  [M + 18.6, M + 21.6, 'dim', '<h2>Danae and Nikos will return.</h2><p>All footage recorded in the game.</p>', 0.3, 0.5],
];
