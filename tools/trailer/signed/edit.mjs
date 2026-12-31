// The teaser "Signature required": no plot and no cities, one idea. The same rules as ../edit.mjs.
import {cut} from '../cut.mjs';
export const BLOW = 0.5;
/** What the walk is about: one picture for every blow of the drum. */
export const BLOWS = [
  ['i_sun1', 2.4],
  ['i_sun3', 1],
  ['eiffel', 0.4],
  ['i_boom', 1.2],
  ['ben', 0.4],
  ['i_wheel_beam', 1],
  ['their_fall', 1],
  ['two_suns', 2.2],
];
export const {CUTS, TOTAL, NEED, when} = cut([
  ['card', 0, 2.2],
  ['s_feet', 1.1, 3.3],
  ['s_box', 0.2, 3.4],
  ['s_back', 0.2, 3.7],
  ['s_face', 0.2, 3.9],
  ...BLOWS.map(([shot, from]) => [shot, from, BLOW]),
  ['s_hall', 0, 7.7],
  ['card', 0, 3.3],
  ['card', 0, 5.8],
]);
