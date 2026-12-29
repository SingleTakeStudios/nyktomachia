// The story trailer: two people, what they lost, and why it was taken. Told only with lines of the game. It stops at the last door.
// The same rules as ../edit.mjs: [shot, in, length], whole beats where the music leads.
import { cut } from '../cut.mjs';
const war = 60 / 152;
export const BEAT = { war };
export const { CUTS, TOTAL, NEED, when } = cut([
  // a Friday like any other
  ['i_isle', 0.5, 2.6], ['i_couple', 0.4, 4.3], ['i_van_town', 0.2, 2], ['i_nikos', 2.35, 2.65], ['i_van_coast', 0.3, 3.2], ['i_danae', 0, 4],
  // the sun, and everything under it
  ['i_arr1', 3.5, 3.4], ['i_sun1', 1.4, 2], ['i_sun2', 2.6, 2.6], ['card', 0, 2.6],
  ['envoy', 0.1, 4.15], ['athens0', 1.5, 1.7], ['world_map', 1, 0.8], ['tower', 1, 0.8], ['nyc', 3, 0.85], ['tok', 0.6, 0.95], ['world_map', 2.4, 1.9], ['fallen_i', 3.2, 2.5], ['when', 0.1, 2],
  ['fight_a', 0.5, 4 * war], ['ist_sky', 0.4, 5 * war], ['mos_fight', 0.5, 4 * war], ['walls', 0.5, 3 * war], ['jump', 0.3, 4 * war], ['nyc_fight', 0.6, 4 * war], ['i_titan_low', 0, 4 * war], ['fallen', 3.2, 8 * war],
  // Paris
  ['talk', 0.3, 5.3], ['lock', 1.1, 3.9], ['lock_him', 0.9, 2.1], ['par_wall', 0.4, 3], ['alone', 0.2, 6.6], ['card', 0, 2.9],
  // why they came
  ['counted', 0.3, 3.4], ['river', 0.5, 3], ['sung', 0.5, 3], ['counted', 7, 3.3], ['card', 0, 2.6], ['rings', 1.6, 2.2], ['queue', 0.4, 2.2],
  // four days late
  ['tower', 1.4, 2.6], ['late', 0.3, 1.7], ['late_him', 0, 1.75], ['hold', 0, 1.35], ['late_him', 3.8, 1.2], ['hold', 1.35, 1.05],
  ['par_lamps', 3.4, 6 * war], ['syd_fire', 0.4, 5 * war], ['rio_drums', 0.4, 4 * war], ['sfo_step', 3, 6 * war], ['lon_bell', 0.4, 5 * war], ['mum_train', 3.8, 4 * war], ['cap_kites', 1.2, 5 * war], ['nai_run', 2, 5 * war], ['nyc_heave', 4.8, 5 * war], ['cai_up', 0.4, 5 * war], ['core', 0.8, 4 * war], ['fallen', 3.2, 10 * war],
  // where the ships come from
  ['road', 0.3, 5], ['galaxy', 1.8, 4.4], ['earth_up', 3.2, 2.2], ['warp', 1.4, 3.2], ['planet', 1.2, 2.4], ['hit', 1, 2.8], ['their_fall', 0.2, 2.1], ['march', 0.1, 4.3],
  ['har_fight', 1.6, 5 * war], ['whistle', 1.2, 4 * war], ['fac_fight', 3.4, 5 * war], ['space', 0.3, 6 * war], ['lanterns', 1.6, 4 * war], ['cap_fight', 0, 8 * war],
  // two more years
  ['i_van_coast', 0.3, 3.5], ['card', 0, 5],
  ['menu', 0, 14.6], ['card', 0, 0.4], ['way', 0.2, 10], ['card', 0, 0.8],
]);
