// The fourth trailer: the whole journey, with real pictures of every place, told by the people the couple meet. It stops before the end of the story.
// The same rules as ../edit.mjs: [shot, in, length], whole beats where the music leads.
import { cut } from '../cut.mjs';
const war = 60 / 152, slow = 60 / 84;
export const BEAT = { war, slow };
export const { CUTS, TOTAL, NEED, when } = cut([
  // somewhere else, later
  ['two_suns', 1.1, 3.6], ['parcel', 0.2, 2.9], ['ome', 0.2, 8.5], ['card', 0, 2.5],
  // a perfectly normal Friday
  ['i_isle', 0.5, 2.7], ['i_van_town', 0.2, 2.6], ['i_arr1', 3.5, 3.4], ['i_sun1', 1.4, 2], ['i_sun3', 1.6, 3.4], ['card', 0, 2.2],
  ['i_chora', 0.5, 4 * war], ['i_titan_low', 0, 5 * war], ['i_jet_laser', 0.8, 3 * war], ['fallen_i', 3.2, 8 * war],
  // what was taken
  ['athens0', 1.5, 5 * slow], ['thess1', 1, 2 * slow], ['serres1', 1, 2 * slow], ['xanthi0', 1.8, 2 * slow], ['ist_fog', 0.8, 2 * slow],
  ['mos_snow', 2.5, 2 * slow], ['mos_vera', 0.2, 7 * slow], ['tbi', 2.2, 3 * slow], ['dub', 2.2, 2 * slow], ['mum', 1.8, 2 * slow], ['sha', 3.6, 3 * slow], ['tok', 0.6, 2 * slow], ['tok_haru', 0.2, 6 * slow], ['syd', 1.8, 2 * slow], ['rio', 3, 3 * slow],
  ['sfo_man', 1, 2 * slow], ['nyc', 3, 2 * slow], ['nyc_sal', 0.2, 7 * slow], ['lon', 1, 2 * slow], ['par', 1.4, 2 * slow], ['par_wall', 0.2, 5 * slow], ['cap_birds', 0.5, 2 * slow], ['nai', 1.5, 2 * slow], ['cai', 0.8, 4 * slow],
  // and who was met
  ['ice', 1.2, 3], ['eldri', 1.3, 2.4], ['eldri_near', 0.4, 5.2], ['mercy', 0.5, 2.2], ['wave', 0.4, 2.2], ['elephants', 0.3, 4.9],
  // how it was given back
  ['mos_fight', 0.5, 4 * war], ['nyc_fight', 0.6, 4 * war], ['mum_train', 3.8, 5 * war], ['sha_fight', 0.6, 3 * war], ['tok_kaiju', 0, 4 * war], ['syd_arch', 0.6, 5 * war], ['fly_syd', 2.9, 4 * war], ['rio_fight', 0.8, 3 * war], ['sfo_step', 3, 6 * war], ['nyc_heave', 4.8, 5 * war], ['lon_ring', 0, 5 * war], ['par_fight', 0, 3 * war], ['par_lamps', 3.4, 7 * war], ['nai_run', 2, 5 * war], ['cai_lance', 3.4, 6 * war], ['fallen', 3.2, 9 * war],
  // one address left
  ['galaxy', 0.5, 4], ['galaxy_him', 0.2, 3.3], ['earth_up', 3.2, 2.4], ['stars', 0, 2], ['warp', 1.4, 3.4], ['planet', 1.2, 2.8], ['space', 0.1, 3.2], ['hit', 0.9, 2.9], ['out', 0, 3.5], ['their_fall', 0.2, 2], ['van_falls', 0.4, 2.6],
  // their world
  ['belts', 1.6, 2], ['march', 0.1, 6], ['belts_him', 0.2, 2.8], ['queue', 0.4, 2.4], ['queue_him', 0.2, 4], ['rings', 1.6, 3.8],
  ['har_fight', 1.6, 5 * war], ['fac_fight', 3.4, 5 * war], ['cap_fight', 0, 8 * war], ['lanterns', 1.6, 6.2],
  ['menu', 0, 14.6], ['card', 0, 0.4], ['brake', 0.2, 4], ['card', 0, 0.8],
]);
