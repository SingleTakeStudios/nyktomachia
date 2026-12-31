// The story trailer "The whole way": one line from the first morning to the last door. It stops before the answer. The same rules as ../edit.mjs.
import {cut} from '../cut.mjs';
const war = 60 / 152,
  slow = 60 / 84;
export const BEAT = {war, slow};
export const {CUTS, TOTAL, NEED, when} = cut([
  // the morning
  ['i_isle', 0.5, 5],
  ['i_depot', 0.4, 2.4],
  ['i_nikos', 0.3, 4.2],
  // the theft
  ['i_arr1', 3.5, 3.4],
  ['i_sun1', 1.4, 4.2],
  ['ships', 0.3, 8.3],
  ['card', 0, 0.8],
  // what they took
  ['nyc', 3, 3 * slow],
  ['xanthi0', 1.8, 4 * slow],
  ['athens0', 1.5, 4 * slow],
  ['thess1', 1, 4 * slow],
  ['mos_snow', 2.5, 3 * slow],
  ['tok', 0.6, 4 * slow],
  ['cai', 0.8, 3 * slow],
  ['lon', 1, 4 * slow],
  ['par', 1.4, 4 * slow],
  ['par_wall', 0.2, 5 * slow],
  // who stayed
  ['tok_haru', 0.2, 4.5],
  ['eldri_near', 0.4, 5.9],
  ['mercy', 0.3, 2.8],
  // the smallest army in the world
  ['i_crate', 0.5, 4.8],
  ['general', 0.4, 3.6],
  ['berets', 0.3, 4.4],
  ['private_him', 0.1, 5.3],
  // the way back
  ['i_chora', 0.5, 4 * war],
  ['parade_front', 0.8, 4 * war],
  ['mos_fight', 0.5, 4 * war],
  ['race', 0.3, 11 * war],
  ['race_front', 0.5, 6 * war],
  ['tok_kaiju', 0, 4 * war],
  ['syd_arch', 0.6, 5 * war],
  ['sfo_step', 3, 6 * war],
  ['nyc_heave', 4.8, 5 * war],
  ['lon_ring', 0, 5 * war],
  ['par_lamps', 3.4, 6 * war],
  ['nai_run', 2, 5 * war],
  ['fallen_i', 3.2, 7 * war],
  ['lights', 0.2, 17 * war],
  ['fallen', 3.2, 8 * war],
  // the last address
  ['galaxy', 0.5, 5],
  ['earth_up', 3.2, 2.4],
  ['warp', 1.4, 3],
  ['planet', 1.2, 2.6],
  ['two_suns', 1.1, 2.4],
  ['van_falls', 0.4, 2.8],
  ['parcel', 0.2, 2.9],
  ['ome', 0.2, 8.6],
  ['cap_fight', 0, 8 * war],
  // the end
  ['door', 0.2, 4.3],
  ['opens', 1, 5.4],
  ['paper', 0.4, 3.2],
  ['card', 0, 0.9],
  ['menu', 0, 14.6],
  ['card', 0, 0.4],
]);
