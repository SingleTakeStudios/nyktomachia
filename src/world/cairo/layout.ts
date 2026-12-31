import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are at the edge of Cairo, in Giza: nine million people, one street, and then the desert with the oldest addresses in the world. */
const LANDMARKS: Landmark[] = [
  ['Great Pyramid', -1311, 387, 170],
  ['Pyramid of Khafre', -1711, 765, 160],
  ['Pyramid of Menkaure', -1887, 1149, 100],
  ['Sphinx', -998, 856, 60],
  ['Al Haram Cinema', 1319, -1322, 70],
  ['Mena House', -1450, -260, 160],
  ['Remaya Square', -1900, -700, 180],
];
const named = (name: string, icon: string): Site => {
  const l = LANDMARKS.find(v => v[0] === name)!;
  return {
    id: name.toLowerCase().replaceAll(' ', '-'),
    name,
    x: l[1],
    z: l[2],
    yaw: 0,
    flat: 0,
    icon,
  };
};
export const CAIRO_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const CAIRO_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Pyramids Road',
    x: -1179,
    z: -192,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Pyramid Plateau',
    x: -1180,
    z: 640,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Kafr Ghati',
    x: -671,
    z: -273,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Mariouteya',
    x: -299,
    z: 611,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Shabramant Road',
    x: -259,
    z: 1936,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Great Pyramid', 'A'],
      ['Pyramid of Khafre', 'B'],
      ['Sphinx', 'Σ'],
      ['Al Haram Cinema', 'C'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** Layla's mirrors, in the order in which the light travels. The first one catches it as it comes out of the Great Pyramid. */
export const MIRRORS: readonly (readonly [number, number])[] = [
  [-1130, 540],
  [-930, 790],
  [-1500, 900],
  [-1760, 1080],
  [-1380, 1370],
];
/** Out in the sand, with three pyramids in a row: the menu's backdrop. */
export const DUNES = {x: -1980, z: 1560, yaw: 2.7};
