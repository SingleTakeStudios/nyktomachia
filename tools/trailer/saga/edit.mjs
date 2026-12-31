// The story trailer: everything that has happened, and everything that will. The same rules as ../edit.mjs: [shot, in, length], whole beats where the music leads.
// What can be played is shown in shots. What cannot be played yet has no pictures; its names play it themselves (acts.mjs).
import {cut} from '../cut.mjs';
const war = 60 / 152,
  slow = 60 / 84;
export const BEAT = {war, slow};
/** The cities to come, with their beats of the slow song. */
export const TOUR = [
  ['moscow', 5],
  ['tbilisi', 5],
  ['dubai', 4],
  ['mumbai', 4],
  ['shanghai', 4],
  ['tokyo', 5],
  ['sydney', 4],
  ['antarctica', 9],
  ['rio', 4],
  ['sanfrancisco', 4],
  ['newyork', 4],
  ['london', 4],
  ['paris', 6],
  ['capetown', 4],
  ['nairobi', 5],
  ['cairo', 7],
];
const list = [
  // a parcel
  ['card', 0, 1.6],
  ['i_isle', 0.5, 2.7],
  ['i_van_town', 0.2, 1.9],
  ['card', 0, 3.6],
  // the sun
  ['i_earth', 0.4, 3],
  ['i_arr1', 3.5, 3.4],
  ['i_sun1', 1.4, 2.4],
  ['i_sun2', 2.6, 2.6],
  ['i_sun3', 1.6, 3.6],
  ['card', 0, 2.6],
  // two couriers
  ['i_march', 0.3, 3],
  ['joke_side', 0.6, 3],
  ['i_chora', 0.5, 6 * war],
  ['i_boom', 0.5, 4 * war],
  ['i_titan_low', 0, 6 * war],
  ['i_breach1', 0, 4 * war],
  ['i_jet_laser', 0.8, 6 * war],
  ['fallen_i', 3.2, 10 * war],
  // the walls, and what was taken behind them
  ['wall', 0.9, 4.6],
  ['bow', 0.6, 2.6],
  ['athens0', 1.5, 5 * slow],
  ['thess1', 1, 4 * slow],
  ['serres1', 1, 4 * slow],
  ['xanthi0', 1.8, 4 * slow],
  ['whisper', 0.6, 2.2],
  ['ist_fog', 0.8, 6 * slow],
  // the two of them, and what couriers do
  ['ask_a', 0.2, 2.4],
  ['ask_b', 0.2, 3],
  ['dep_roll', 0.6, 2.6],
  ['dep_off', 1.3, 2.4],
  ['white', 0.2, 6 * war],
  ['fight_a', 0.5, 4 * war],
  ['ist_sky', 0.4, 6 * war],
  ['walls', 0.5, 4 * war],
  ['spire', 1.4, 4 * war],
  ['snow', 0.5, 4 * war],
  ['race', 0.6, 6 * war],
  ['ist_bridge', 0.4, 6 * war],
  ['ist_quay', 0.4, 4 * war],
  ['colossus', 0.2, 6 * war],
  ['jump', 0.3, 4 * war],
  ['fall', 0, 6 * war],
  ['shield', 0.8, 6 * war],
  ['inside', 0.3, 4 * war],
  ['core', 0.8, 6 * war],
  ['fallen', 3.2, 10 * war],
  ['horns', 1, 4.2],
  ['king', 0.8, 3],
  // the rest of the road
  ['card', 0, 3.4],
  ...TOUR.map(([, n]) => ['card', 0, n * slow]),
  // their world, and the last delivery
  ['card', 0, 4.2],
  ['card', 0, 5.6],
  ['card', 0, 5],
  ['card', 0, 7],
  ['menu', 0, 14.6],
  ['card', 0, 0.6],
];
export const {CUTS, TOTAL, NEED, when} = cut(list);
// the blank stretches, by name
const cards = CUTS.filter(c => c.shot === 'card'),
  names = [
    'open',
    'nosender',
    'studio',
    'road',
    ...TOUR.map(([n]) => n),
    'jump',
    'world',
    'sign',
    'sun',
    'end',
  ];
export const AT = Object.fromEntries(names.map((n, i) => [n, cards[i].at])),
  LEN = Object.fromEntries(names.map((n, i) => [n, cards[i].len]));
