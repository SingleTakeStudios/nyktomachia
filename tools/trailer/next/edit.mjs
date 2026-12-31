// The third trailer: a joke, the story so far, and every city still to come, in words only. The same rules as ../edit.mjs: [shot, in, length], whole beats where the music leads.
import {cut} from '../cut.mjs';
const war = 60 / 152,
  slow = 60 / 84;
export const BEAT = {war, slow};
export const {CUTS, TOTAL, NEED, when} = cut([
  // the joke
  ['joke_side', 0.6, 4.3],
  ['joke_hud', 1.5, 3.65],
  ['joke_wide', 4.4, 2.6],
  ['joke_stop', 0.4, 3],
  ['card', 0, 2.6],
  // the day the sun went out
  ['i_earth', 0.4, 4.2],
  ['i_arr1', 3.5, 3.4],
  ['i_sun1', 1.4, 2.4],
  ['i_sun2', 2.6, 2.6],
  ['i_sun3', 1.6, 3.6],
  ['card', 0, 1.5],
  ['i_march', 0.3, 3],
  // the war
  ['i_chora', 0.5, 6 * war],
  ['i_titan_low', 0, 6 * war],
  ['i_breach1', 0, 4 * war],
  ['i_jet_laser', 0.8, 6 * war],
  ['fallen_i', 3.2, 8 * war],
  ['dep_off', 1.3, 6 * war],
  ['red', 0.2, 3 * war],
  ['cyan', 0.2, 3 * war],
  ['white', 0.2, 6 * war],
  // what was taken
  ['athens0', 1.5, 5 * slow],
  ['thess1', 1, 4 * slow],
  ['serres1', 1, 4 * slow],
  ['xanthi0', 1.8, 4 * slow],
  ['whisper', 0.6, 2.2],
  ['ist_fog', 0.8, 6 * slow],
  // and how they took it back
  ['fight_a', 0.5, 4 * war],
  ['ist_sky', 0.4, 6 * war],
  ['snow', 0.5, 4 * war],
  ['race', 0.6, 6 * war],
  ['ist_bridge', 0.4, 6 * war],
  ['colossus', 0.2, 6 * war],
  ['jump', 0.3, 4 * war],
  ['fall', 0, 6 * war],
  ['shield', 0.8, 6 * war],
  ['core', 0.8, 6 * war],
  ['fallen', 3.2, 10 * war],
  // the cities to come: Asia, the south, America, Europe, Africa, and then the aliens' own world
  ['card', 0, 16 * war],
  ['card', 0, 8 * war],
  ['card', 0, 10 * war],
  ['card', 0, 8 * war],
  ['card', 0, 12 * war],
  ['card', 0, 5],
  ['menu', 0, 14.6],
  ['card', 0, 6.4],
]);
