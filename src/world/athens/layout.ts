import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

const LANDMARKS: Landmark[] = [
  ['Acropolis', -560, 480, 190],
  ['Lycabettus', 900, -660, 330],
  ['Philopappou', -1010, 960, 240],
  ['Old Stadium', 747, 909, 150],
  ['Archaeological Museum', -40, -1448, 110],
  ['Temple of Olympian Zeus', 10, 740, 120],
  ['National Garden', 360, 330, 220],
  ['Ancient Agora', -900, 90, 170],
  ['Areopagus', -824, 416, 60],
];
/** Central Athens. The neighbourhoods, doors and drop boxes come out of the map data; the rest is placed by hand. */
export const ATHENS_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const ATHENS_SITES: Site[] = [
  {id: 'depot', name: 'Syntagma', x: 123, z: 58, yaw: 0, flat: 0, icon: 'P'},
  {
    id: 'landing',
    name: 'Acropolis',
    x: -492,
    z: 462,
    yaw: 0,
    flat: 0,
    icon: 'X',
  },
  {
    id: 'spire1',
    name: 'Spire: Lycabettus',
    x: 1059,
    z: -770,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Philopappou',
    x: -985,
    z: 930,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Old Stadium',
    x: 747,
    z: 909,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'museum',
    name: 'Archaeological Museum',
    x: -106,
    z: -1448,
    yaw: 0,
    flat: 0,
    icon: 'M',
  },
  {
    id: 'zeus',
    name: 'Temple of Olympian Zeus',
    x: 30,
    z: 760,
    yaw: 0,
    flat: 0,
    icon: 'Z',
  },
  {
    id: 'garden',
    name: 'National Garden',
    x: 330,
    z: 330,
    yaw: 0,
    flat: 0,
    icon: 'G',
  },
];
