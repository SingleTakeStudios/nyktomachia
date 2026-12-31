// The teaser "Now in 4K", for Discord: one side delivery in half a minute. The same rules as ../edit.mjs.
// The clips `hello` and `give` were brightened before the cut, because the door is in the shade: ffmpeg -vf "eq=gamma=1.42:saturation=1.12:contrast=1.04".
import {cut} from '../cut.mjs';
const beat = 60 / 140;
export const {CUTS, TOTAL, NEED, when} = cut([
  ['box', 0.2, 3.1],
  ['pair', 0.3, 3.5],
  ['careful', 0.3, 3.05],
  ['fast1', 0.1, 4 * beat],
  ['fast2', 0.4, 4 * beat],
  ['fast3', 0.2, 4 * beat],
  ['drones', 0.4, 10 * beat],
  ['hello', 0.6, 3.3],
  ['give', 0, 3.7],
  ['who', 0.2, 4.4],
  ['fan', 0.2, 2.6],
  ['away', 0.1, 5.6],
]);
