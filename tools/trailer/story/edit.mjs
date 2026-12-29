// The second trailer: the whole story so far, from the day the sun went out to Istanbul. The same rules as ../edit.mjs: [shot, in, length], whole beats where the music leads.
// Shots that begin with i_ are the island shots of ../shots.js.
import { cut } from '../cut.mjs';
const war = 60 / 152, slow = 60 / 84, end = 60 / 128;
export const BEAT = { war, slow, end };
export const { CUTS, TOTAL, NEED, when } = cut([
  // the day the sun went out
  ['card', 0, 2.4], ['i_earth', 0.4, 4.2], ['i_isle', 0.6, 2.6], ['i_van_town', 0.3, 1.8], ['i_arr0', 0.6, 2.6], ['i_arr1', 3.5, 3.4], ['i_sun1', 1.4, 2.6], ['i_sun2', 2.6, 2.8], ['i_sun3', 1.6, 3.6], ['card', 0, 1.5], ['i_march', 0.3, 3],
  // the island
  ['i_chora', 0.5, 6 * war], ['i_boom', 0.5, 4 * war], ['i_over', 0.4, 4 * war], ['i_spire', 2.5, 6 * war], ['i_titan_low', 0, 6 * war], ['i_breach1', 0, 6 * war], ['i_jet_laser', 0.8, 6 * war], ['i_hall', 0.2, 4 * war], ['i_jet_rockets', 0.2, 4 * war], ['fallen_i', 3.2, 10 * war],
  // the wall, and the way over it
  ['wall', 0.9, 3.2], ['bow', 0.6, 2.4], ['card', 0, 0.7],
  ['dep_drive', 0.2, 6 * war], ['dep_roll', 0.8, 6 * war], ['dep_off', 1.3, 6 * war], ['red', 0.2, 3 * war], ['cyan', 0.2, 3 * war], ['white', 0.2, 6 * war], ['gate', 0.6, 10 * war],
  // what was taken
  ['athens0', 1.5, 5 * slow], ['thess1', 1, 4 * slow], ['serres1', 1, 4 * slow], ['xanthi0', 1.8, 4 * slow], ['whisper', 0.6, 2.2], ['ist_fog', 0.8, 6 * slow],
  // five cities
  ['fight_a', 0.5, 6 * war], ['ist_sky', 0.4, 6 * war], ['walls', 0.5, 5 * war], ['spire', 1.4, 5 * war], ['snow', 0.5, 5 * war], ['race', 0.6, 5 * war], ['race_front', 0.3, 4 * war], ['ist_bridge', 0.4, 6 * war], ['ist_quay', 0.4, 6 * war], ['colossus', 0.2, 6 * war], ['jump', 0.3, 4 * war], ['fall', 0, 6 * war],
  // the two of them
  ['ask_a', 0.2, 2.6], ['ask_b', 0.2, 3.4],
  // the ships
  ['shield', 0.8, 6 * war], ['inside', 0.3, 4 * war], ['core', 0.8, 6 * war], ['cutbeam', 0.2, 6 * war],
  ['i_titan', 0.6, 2 * war], ['walls', 3, 2 * war], ['i_jet_laser', 4, 2 * war], ['colossus', 2.9, 2 * war], ['i_squad', 0.8, 2 * war], ['race', 3, 2 * war], ['ist_quay', 3, 2 * war], ['white', 2.8, 2 * war], ['fallen', 3.2, 12 * war],
  // and what came back
  ['horns', 1, 4.2], ['king', 0.8, 3.2], ['beacon', 1.5, 4.4],
  ['menu', 0, 14.6], ['card', 0, 0.5], ['ist_q', 0, 2.5], ['ist_a', 0, 3.1], ['card', 0, 0.8],
]);
