// The third story trailer, "On three": the sky falls, a man in New York counts, and the whole world lifts. The people speak lines of the game. It stops before the end of the story.
// The same rules as ../edit.mjs: [shot, in, length], whole beats where the music leads. The music (score.py) is written onto these cuts.
import { cut } from '../cut.mjs';
const war = 60 / 152, slow = 60 / 84;
export const BEAT = { war, slow }, HOLD = 0.75;
export const { CUTS, TOTAL, NEED, when } = cut([
  // something is slowing down
  ['card', 0, 1.4], ['i_fleet1', 0.4, 7.4], ['fleet', 1.6, 4.9], ['i_arr1', 3.5, 3.2], ['i_sun1', 1.4, 2.6], ['i_sun2', 2.6, 2.8], ['i_sun3', 1.6, 3], ['card', 0, 2.5],
  // what they stole, one city after the other. In Xanthi it was the sound
  ['athens0', 1.5, 4 * slow], ['l_thess', 1.6, 3 * slow], ['l_ser', 0.5, 3 * slow], ['xanthi0', 1.8, 3 * slow], ['hush', 0.2, 5.6],
  ['l_ist', 1.2, 3 * slow], ['l_mos', 0.9, 4 * slow], ['l_tbi', 0.3, 4 * slow], ['dub', 2.2, 3 * slow], ['mum', 1.6, 3 * slow], ['l_sha', 0.6, 4 * slow], ['l_tok', 0.6, 3 * slow], ['l_syd', 0.8, 3 * slow], ['rio', 3, 3 * slow],
  ['sfo_man', 1, 3 * slow], ['nyc', 3, 3 * slow], ['l_lon', 1, 3 * slow], ['l_par', 1.2, 4 * slow], ['cap_birds', 0.5, 3 * slow], ['nai', 1.5, 3 * slow], ['cai', 0.8, 4 * slow],
  // a war
  ['sgt', 0.8, 4.4], ['here', 0.2, 3.1], ['fight_a', 0.5, 4 * war], ['ist_sky', 0.4, 3 * war], ['walls', 0.5, 3 * war], ['colossus', 0.8, 3 * war], ['tok_kaiju', 0, 3 * war],
  // somebody on a chair somewhere
  ['joke_side', 0.6, 4.3], ['joke_hud', 1.5, 3.65], ['joke_wide', 4.4, 2.6], ['joke_stop', 0.4, 2.6],
  // too heavy
  ['nyc', 0, 2.9], ['hands', 0.2, 2.6], ['card', 0, 4.6],
  // everybody put your hands up
  ['sal', 0.2, 4.45], ['hear_lon', 0, 0.95], ['hear_par', 0, 0.95], ['hands', 2.8, 2.15], ['sal_near', 1.6, 1.2], ['hear_cap', 0, 0.95], ['hear_nai', 0, 0.75], ['card', 0, HOLD],
  // three
  ['lift', 0, 7 * war], ['rise', 2, 4 * war],
  ['vinnie', 0.2, 8 * war], ['lon_bell', 0.4, 5 * war], ['jussara', 4.4, 6 * war], ['rio_drums', 0.4, 5 * war],
  ['harbour', 1.4, 5 * war], ['syd_fire', 0.4, 6 * war], ['marcel', 0.9, 4 * war], ['par_lamps', 3.4, 5 * war], ['brake', 1.2, 3 * war], ['core', 0.8, 3 * war],
  ['thandi', 0.3, 5 * war], ['gun', 0.7, 3 * war], ['cloth', 3, 4 * war], ['kamau', 4, 4 * war], ['nai_run', 2, 5 * war], ['cai_lance', 3.4, 4 * war], ['cai_up', 0.4, 5 * war], ['hole', 0.5, 5 * war],
  ['fallen_i', 3.2, 5 * war], ['cutbeam', 0.8, 4 * war], ['fallen', 3.2, 7 * war],
  // so many of us, and one address
  ['towers', 6.1, 1.4], ['beacon', 0.4, 3.2], ['noor', 0.4, 2.5], ['deal', 0.5, 3], ['galaxy', 1.8, 4.3], ['earth_up', 3.2, 2.3], ['warp', 1.4, 3], ['planet', 1.2, 2.8], ['two_suns', 1.1, 2.2],
  // the last steps
  ['har_fight', 1.6, 5 * war], ['march', 2, 3 * war], ['fac_fight', 3.4, 4 * war], ['space', 0.3, 4 * war], ['cap_fight', 0, 8 * war], ['steps', 0.6, 6.4],
  ['menu', 0, 14.6], ['card', 0, 0.5], ['blue_sal', 0.2, 7.3], ['blue_her', 0.2, 2], ['card', 0, 0.8],
]);
