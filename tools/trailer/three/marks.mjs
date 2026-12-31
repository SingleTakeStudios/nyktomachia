// The cuts that score.py writes to, in seconds.
import {HOLD, TOTAL, when} from './edit.mjs';
const at = {
  arrive: 'i_arr1',
  dark: 'i_sun1',
  studio: 'card#2',
  cities: 'athens0',
  hush: 'hush',
  loud: 'l_ist',
  sgt: 'sgt',
  war: 'fight_a',
  joke: 'joke_side',
  fall: 'nyc#2',
  alone: 'card#3',
  sal: 'sal',
  one: 'hear_cap',
  two: 'hear_nai',
  three: 'lift',
  over: 'towers',
  last: 'har_fight',
  walk: 'steps',
  menu: 'menu',
  end: 'card#5',
  tag: 'blue_sal',
};
console.log(
  JSON.stringify({
    total: TOTAL,
    hold: HOLD,
    ...Object.fromEntries(Object.entries(at).map(([k, s]) => [k, when(s)])),
  }),
);
