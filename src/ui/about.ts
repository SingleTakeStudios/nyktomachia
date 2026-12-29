import { ATHENS, CITY, GAME_TITLE, STUDIO, VERSION } from '../config.ts';
import { t } from '../i18n/i18n.ts';

const link = (u: string, name: string) => `<a href="${u}" target="_blank" rel="noopener">${name}</a>`, h = (s: string) => `<h3>${t(s)}</h3>`;
export const about = () => `
<h3>${t(GAME_TITLE)} ${VERSION}</h3><p>${t('Made by {studio} for the Ultimate AI Game Hackathon by Starfield Labs. An original story; not affiliated with any other game or company.', { studio: STUDIO })}</p>
${h('How AI built this')}<ul>
<li>${t('Claude Code (Claude Opus 5.6) designed and wrote the TypeScript, shaders, missions, dialogue, Greek translation and tests.')}</li>
<li>${t('Claude also wrote the Blender scripts that model the fighter jet, van, alien ships, spires, churches, windmills, trees and pickups.')}</li>
<li>${t('Voices: acted by VoxCPM2 in English and Greek, with an emotion for every line, in the stock voices of Kokoro-82M. Both are open speech models (Apache 2.0), run locally.')}</li>
<li>${t('Whisper, an open speech recogniser by OpenAI, checked the words of every recording.')}</li>
<li>${t('Music and sound effects: composed by Claude as code and synthesised with NumPy.')}</li></ul>
${h('Third-party models and images')}
<p>${t('People, uniforms and their walk, run and idle motion:')} ${link('https://github.com/microsoft/Microsoft-Rocketbox', 'Microsoft Rocketbox')}, copyright (c) 2020 Microsoft, ${link('models/people/LICENSE.txt', 'MIT')}. ${t('Clothes recoloured.')}</p>
<p>${t('Aliens, cars, three guns and the roll, fall and other action clips:')} ${link('https://quaternius.com', 'Quaternius')} (CC0), ${link('https://poly.pizza', 'Poly Pizza')}, ${link('https://quaternius.com/packs/universalanimationlibrary.html', 'Universal Animation Library')}. ${t('Recoloured for this game.')}</p>
<p>${link('https://poly.pizza/m/dse64pqMKAR', t('Motorcycle'))}: Poly by Google, ${link('https://creativecommons.org/licenses/by/3.0/', 'CC BY 3.0')}, Poly Pizza. ${t('Rescaled.')}</p>
<p>${t('Leaves and bark on the trees:')} ${link('https://ambientcg.com', 'ambientCG')}, ${link('https://polyhaven.com', 'Poly Haven')}: Dimitrios Savva, Dario Barresi, Rico Cilliers (CC0). ${t('Rearranged and recoloured.')}</p>
<p>${t('Earth from space:')} NASA Earth Observatory (${t('public domain')}). ${t('Clouds:')} ${link('https://www.solarsystemscope.com/textures/', 'Solar System Scope')}, ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}. ${t('Resized.')}</p>
<p>${t('The streets, buildings and trees of Athens and Thessaloniki:')} ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors')} (ODbL). ${t('Heights:')} ${link('https://registry.opendata.aws/terrain-tiles/', 'Terrain Tiles')} (Mapzen, SRTM, EU-DEM). ${t('Simplified; the monuments are modelled by hand.')}</p>
${h('Software and fonts')}<p>three.js (MIT), Vite (MIT), meshoptimizer (MIT). Barlow Condensed, Saira Stencil One, Sofia Sans (SIL Open Font License 1.1). ${link('licenses.txt', t('Licence texts'))}</p>
<p>${t('The complete list is in CREDITS.md in the source repository.')}</p>`;
export const credits = () => `<div><h1>${t(GAME_TITLE)}</h1><h3>${t(ATHENS ? 'End of Episode 2' : CITY ? 'End of Episode 3' : 'End of Episode 1')}</h3><p>${t('Danae and Nikos will return.')}</p><p>${t('Delivered by')}</p><h3>${t('Danae and Nikos')}</h3><p>${t('and everyone at Pelekanos Express')}</p>${h('A game by')}<p>${STUDIO}</p>${h('Code, design, story, 3D scripts and score')}<p>${t('Claude Code, directed by {studio}', { studio: STUDIO })}</p>${h('Voices')}<p>Kokoro-82M, VoxCPM2</p>${h('People')}<p>Microsoft Rocketbox</p>${h('Creatures, cars and action clips')}<p>Quaternius</p>${h('Motorcycle')}<p>Poly by Google (CC BY 3.0)</p>${h('Leaves and bark')}<p>ambientCG, Poly Haven</p>${h('Maps of Athens and Thessaloniki')}<p>© OpenStreetMap contributors (ODbL)</p>${h('Earth')}<p>NASA Earth Observatory, Solar System Scope (CC BY 4.0)</p>${h('Software and fonts')}<p>three.js, meshoptimizer, Blender, Barlow, Saira, Sofia Sans</p>${h('Made for')}<p>Ultimate AI Game Hackathon, Starfield Labs</p>${h('The boat')}<p>${t('is called Forty Parcels')}</p></div>`;
