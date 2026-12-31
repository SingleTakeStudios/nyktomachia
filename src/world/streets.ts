import {Language} from '../core/enums.ts';
import {CITY} from '../config.ts';
import {language} from '../i18n/i18n.ts';
import {RURAL_ROADS, TOWNS, townOrigin} from './layout.ts';
import type {RoadNetwork} from './roads.ts';

/** A street with a name: Greek, and the same in Latin letters. Metres, as x,z pairs. */
export interface Street {
  el: string;
  en: string;
  half: number;
  pts: ArrayLike<number>;
  box: [x0: number, z0: number, x1: number, z1: number];
}
/** What tools/maps/build.py writes to public/maps/<city>.streets: names, and lines as [name, half width in decimetres, x, z, x, z, ...]. */
export interface StreetFile {
  names: [el: string, en: string][];
  lines: number[][];
}

/** Streets of the invented towns. Every town begins somewhere else in the list. */
const TOWN_STREETS: [string, string][] = [
  ['Ερμού', 'Ermou'],
  ['Ελευθερίου Βενιζέλου', 'Eleftheriou Venizelou'],
  ['Αγίου Νικολάου', 'Agiou Nikolaou'],
  ['Ποσειδώνος', 'Poseidonos'],
  ['Μπουμπουλίνας', 'Boumpoulinas'],
  ['Ρήγα Φεραίου', 'Riga Feraiou'],
  ['Κανάρη', 'Kanari'],
  ['Μιαούλη', 'Miaouli'],
  ['Ανέμων', 'Anemon'],
  ['Γλάρων', 'Glaron'],
  ['Αριάδνης', 'Ariadnis'],
  ['Ομήρου', 'Omirou'],
  ['Οδυσσέως', 'Odysseos'],
  ['Πηνελόπης', 'Pinelopis'],
  ['Αγίας Μαρίνας', 'Agias Marinas'],
  ['Καπετάν Γιώργη', 'Kapetan Giorgi'],
  ['Σφουγγαράδων', 'Sfoungaradon'],
  ['Γιασεμιών', 'Giasemion'],
  ['Λεμονιάς', 'Lemonias'],
  ['Κολοκοτρώνη', 'Kolokotroni'],
  ['Αιγαίου', 'Aigaiou'],
  ['Ναυάρχου Κουντουριώτη', 'Navarchou Kountourioti'],
  ['Φάρου', 'Farou'],
  ['Ελύτη', 'Elyti'],
  ['Σεφέρη', 'Seferi'],
  ['Παπαδιαμάντη', 'Papadiamanti'],
  ['Βουκαμβίλιας', 'Voukamvilias'],
  ['Ευαγγελιστρίας', 'Evangelistrias'],
  ['Καρνάγιου', 'Karnagiou'],
];
/** One name for each of RURAL_ROADS, in the same order. */
const COUNTRY_ROADS: [string, string][] = [
  ['Παραλιακή Χώρας', 'Chora Coast Road'],
  ['Δυτική Παραλιακή', 'West Coast Road'],
  ['Οδός Βορειοδυτικής Ακτής', 'North-West Coast Road'],
  ['Βόρεια Παραλιακή', 'North Coast Road'],
  ['Οδός Κάστρου', 'Kastro Road'],
  ['Ανατολική Παραλιακή', 'East Coast Road'],
  ['Οδός Ελεώνα', 'Eleonas Road'],
  ['Οδός Αστεροσκοπείου', 'Observatory Road'],
  ['Οδός Αετού', 'Aetos Road'],
  ['Οδός Βορινών Δασών', 'North Woods Road'],
  ['Οδός Ακρωτηρίου', 'Cape Road'],
  ['Οδός Κτήματος Δράκου', 'Drakos Estate Road'],
  ['Οδός Οχυρού', 'Fort Road'],
  ['Οδός Λιβαδιού', 'Livadi Road'],
  ['Οδός Άνω Λιβαδιού', 'Upper Livadi Road'],
  ['Οδός Αμμουδιού', 'Ammoudi Road'],
  ['Οδός Αμμόλοφων', 'Dunes Road'],
  ['Οδός Σκάλας', 'Skala Road'],
  ['Οδός Κάμπου', 'Kampos Road'],
  ['Οδός Κάτω Κάμπου', 'Lower Kampos Road'],
  ['Οδός Μαραθιού', 'Marathi Road'],
  ['Οδός Αμπέλου', 'Ampelos Road'],
  ['Οδός Αμπελώνων', 'Vineyard Road'],
  ['Οδός Πηγής', 'Pigi Road'],
  ['Οδός Άνω Πηγής', 'Upper Pigi Road'],
  ['Οδός Καλαμιού', 'Kalami Road'],
  ['Οδός Πεύκης', 'Pefki Road'],
  ['Οδός Αλωνιού', 'Aloni Road'],
];

const street = (
  [el, en]: [string, string],
  half: number,
  pts: number[],
): Street => {
  const box: Street['box'] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pts.length; i += 2) {
    box[0] = Math.min(box[0], pts[i]!);
    box[1] = Math.min(box[1], pts[i + 1]!);
    box[2] = Math.max(box[2], pts[i]!);
    box[3] = Math.max(box[3], pts[i + 1]!);
  }
  return {el, en, half, pts, box};
};

let real: Street[] = [];
/** Keeps the real names of a city for streetsOf(). */
export function openStreets(f: StreetFile) {
  real = f.lines.map(([n, half, ...pts]) =>
    street(f.names[n!]!, half! / 10, pts),
  );
  return real;
}

/** Every named street, the widest first. */
export function streetsOf(roads: RoadNetwork): Street[] {
  if (CITY) return real;
  const out: Street[] = [],
    rural = roads.edges.filter(e => !e.urban);
  let at = 0;
  RURAL_ROADS.forEach((r, i) => {
    const pts: number[] = [];
    for (let k = 1; k < r.pts.length; k++) pts.push(...rural[at++]!.pts);
    out.push(street(COUNTRY_ROADS[i]!, r.half, pts));
  });
  TOWNS.forEach((t, i) => {
    const o = townOrigin(t),
      w = t.cols * t.block,
      d = t.rows * t.block;
    let n = i * 11;
    const name = () => TOWN_STREETS[n++ % TOWN_STREETS.length]!;
    for (let r = 0; r <= t.rows; r++)
      out.push(
        street(name(), 4, [o.x, o.z + r * t.block, o.x + w, o.z + r * t.block]),
      );
    for (let c = 0; c <= t.cols; c++)
      out.push(
        street(name(), 4, [o.x + c * t.block, o.z, o.x + c * t.block, o.z + d]),
      );
  });
  return out.sort((a, b) => b.half - a.half);
}
export const streetName = (s: Street) =>
  language() === Language.Greek ? s.el : s.en;

/** The street someone is on, or null away from all of them. At a crossing it stays with `now`, so the name does not flicker. */
export function streetAt(
  all: readonly Street[],
  x: number,
  z: number,
  now: Street | null = null,
): Street | null {
  let best: Street | null = null,
    bd = Infinity;
  for (const s of all) {
    const m = s.half + 5;
    if (
      x < s.box[0] - m ||
      z < s.box[1] - m ||
      x > s.box[2] + m ||
      z > s.box[3] + m
    )
      continue;
    const p = s.pts;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i]!,
        az = p[i + 1]!,
        dx = p[i + 2]! - ax,
        dz = p[i + 3]! - az,
        t = Math.min(
          1,
          Math.max(
            0,
            ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1),
          ),
        ),
        d = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (d < m && d - (s.el === now?.el ? 5 : 0) < bd) {
        bd = d - (s.el === now?.el ? 5 : 0);
        best = s;
      }
    }
  }
  return best;
}
