// The joke trailer "Does it have brakes?": a very serious film that somebody keeps ruining. The same rules as ../edit.mjs.
import {cut} from '../cut.mjs';
export const {CUTS, TOTAL, NEED, when} = cut([
  // it could still be serious
  ['i_earth', 0.6, 3.9],
  ['i_arr1', 0.6, 4],
  ['card', 0, 1.7],
  ['leap', 0, 3.4],
  // one van
  ['card', 0, 1.3],
  ['joke_side', 0.2, 2.9],
  ['joke_wide', 4.1, 3.3],
  ['joke_stop', 0.1, 3.1],
  // one marriage
  ['card', 0, 1.3],
  ['boat_a', 0, 8.15],
  ['boat_b', 0, 3],
  // no plan
  ['card', 0, 1.3],
  ['parking', 1.7, 4.7],
  ['runway', 0.75, 5.2],
  // and somebody on a chair
  ['h_careful', 0.2, 3.4],
  ['joke_hud', 0, 6.9],
  ['joke_stop', 3.2, 1.9],
  ['h_give', 0, 3.7],
  ['h_who', 0.2, 6],
  // the present
  ['gift_all', 0.9, 3],
  ['gift_ask', 0.2, 2.3],
  ['gift_tak', 0, 2.9],
  ['gift_up', 3, 2.9],
  ['gift_gone', 0, 1.9],
  ['i_menu', 0.2, 5.6],
  ['card', 0, 4.4],
]);
