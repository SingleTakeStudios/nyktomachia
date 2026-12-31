import type {Site} from '../layout.ts';
import {cityLayout, type Landmark, type Places} from '../realcity/layout.ts';
import places from './places.json' with {type: 'json'};

/** Where things are in Paris: one river, two banks, and a tower that can be seen from both. */
const LANDMARKS: Landmark[] = [
  ['Eiffel Tower', -1871, 189, 130],
  ['Champ de Mars', -1420, 560, 300],
  ['Arc de Triomphe', -1834, -1535, 110],
  ['Place de la Concorde', 88, -612, 150],
  ['Tuileries Garden', 520, -400, 260],
  ['The Louvre', 1130, -120, 240],
  ['Pont des Arts', 1264, 244, 90],
  ['Pont Neuf', 1541, 361, 90],
  ['Notre-Dame', 2191, 786, 130],
  ['The Panthéon', 1913, 1535, 90],
  ['Les Invalides', -547, 549, 160],
  ['Opéra Garnier', 861, -1338, 100],
  ['Place Vendôme', 697, -834, 80],
  ['Luxembourg Garden', 1250, 1450, 260],
  ["Musée d'Orsay", 498, -14, 100],
  ['Centre Pompidou', 2363, -79, 100],
  ['Parc Monceau', -734, -2150, 200],
  ['Montparnasse Tower', 142, 1992, 80],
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
export const PARIS_LAYOUT = cityLayout(places as unknown as Places, LANDMARKS);
export const PARIS_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Place de la Concorde',
    x: 61,
    z: -539,
    yaw: 0,
    flat: 0,
    icon: 'P',
  }, // where the couple arrives
  {
    id: 'landing',
    name: 'Champ de Mars',
    x: -1416,
    z: 547,
    yaw: 0,
    flat: 0,
    icon: 'X',
  }, // under the mothership
  {
    id: 'spire1',
    name: 'Spire: Parc Monceau',
    x: -734,
    z: -2206,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: Les Halles',
    x: 1944,
    z: -297,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Luxembourg',
    x: 1402,
    z: 1532,
    yaw: 0,
    flat: 0,
    icon: 'S',
  },
  ...(
    [
      ['Eiffel Tower', 'E'],
      ['Arc de Triomphe', 'A'],
      ['Notre-Dame', 'N'],
      ['The Louvre', 'L'],
      ['Opéra Garnier', 'O'],
    ] as const
  ).map(([n, i]) => named(n, i)),
];
/** On the terrace of the Trocadéro, looking at the tower: the menu's backdrop. */
export const CHAILLOT = {x: -2338, z: -249, yaw: 2.327};
