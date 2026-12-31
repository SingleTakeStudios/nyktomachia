import {hangar} from './strip.ts';
/**
 * Hand-placed geography of Thalassini, a fictional Aegean island. Names are English here; `t()` turns them into Greek.
 * Pure data: no three.js, so it can be unit-tested and drawn on the map.
 * x = east, z = south, metres from the island centre.
 */
import {CITY, byCity} from '../config.ts';
import {ATHENS_LAYOUT, ATHENS_SITES} from './athens/layout.ts';
import {SERRES_LAYOUT, SERRES_SITES} from './serres/layout.ts';
import {XANTHI_LAYOUT, XANTHI_SITES} from './xanthi/layout.ts';
import {
  CAPITAL_LAYOUT,
  CAPITAL_SITES,
  FACTORY_LAYOUT,
  FACTORY_SITES,
  HARBOUR_LAYOUT,
  HARBOUR_SITES,
} from './theirs/layout.ts';
import {CAIRO_LAYOUT, CAIRO_SITES} from './cairo/layout.ts';
import {NAIROBI_LAYOUT, NAIROBI_SITES} from './nairobi/layout.ts';
import {CAPETOWN_LAYOUT, CAPETOWN_SITES} from './capetown/layout.ts';
import {PARIS_LAYOUT, PARIS_SITES} from './paris/layout.ts';
import {LONDON_LAYOUT, LONDON_SITES} from './london/layout.ts';
import {NEWYORK_LAYOUT, NEWYORK_SITES} from './newyork/layout.ts';
import {
  SANFRANCISCO_LAYOUT,
  SANFRANCISCO_SITES,
} from './sanfrancisco/layout.ts';
import {RIO_LAYOUT, RIO_SITES} from './rio/layout.ts';
import {ANTARCTICA_LAYOUT, ANTARCTICA_SITES} from './antarctica/layout.ts';
import {SYDNEY_LAYOUT, SYDNEY_SITES} from './sydney/layout.ts';
import {TOKYO_LAYOUT, TOKYO_SITES} from './tokyo/layout.ts';
import {SHANGHAI_LAYOUT, SHANGHAI_SITES} from './shanghai/layout.ts';
import {MUMBAI_LAYOUT, MUMBAI_SITES} from './mumbai/layout.ts';
import {DUBAI_LAYOUT, DUBAI_SITES} from './dubai/layout.ts';
import {TBILISI_LAYOUT, TBILISI_SITES} from './tbilisi/layout.ts';
import {MOSCOW_LAYOUT, MOSCOW_SITES} from './moscow/layout.ts';
import {ISTANBUL_LAYOUT, ISTANBUL_SITES} from './istanbul/layout.ts';
import {
  THESSALONIKI_LAYOUT,
  THESSALONIKI_SITES,
} from './thessaloniki/layout.ts';

const REAL = byCity({
  athens: ATHENS_LAYOUT,
  thessaloniki: THESSALONIKI_LAYOUT,
  serres: SERRES_LAYOUT,
  xanthi: XANTHI_LAYOUT,
  istanbul: ISTANBUL_LAYOUT,
  moscow: MOSCOW_LAYOUT,
  tbilisi: TBILISI_LAYOUT,
  dubai: DUBAI_LAYOUT,
  mumbai: MUMBAI_LAYOUT,
  shanghai: SHANGHAI_LAYOUT,
  tokyo: TOKYO_LAYOUT,
  sydney: SYDNEY_LAYOUT,
  antarctica: ANTARCTICA_LAYOUT,
  rio: RIO_LAYOUT,
  sanfrancisco: SANFRANCISCO_LAYOUT,
  newyork: NEWYORK_LAYOUT,
  london: LONDON_LAYOUT,
  paris: PARIS_LAYOUT,
  capetown: CAPETOWN_LAYOUT,
  nairobi: NAIROBI_LAYOUT,
  cairo: CAIRO_LAYOUT,
  harbour: HARBOUR_LAYOUT,
  factory: FACTORY_LAYOUT,
  capital: CAPITAL_LAYOUT,
}); // means something only when CITY is true

export interface Town {
  id: string;
  name: string;
  x: number;
  z: number;
  cols: number;
  rows: number;
  block: number;
  style: 'city' | 'beach' | 'town' | 'suburb' | 'village';
  roadHalf: number;
}
export const ISLAND_TOWNS: Town[] = [
  {
    id: 'port',
    name: 'Chora',
    x: 300,
    z: 2500,
    cols: 13,
    rows: 9,
    block: 100,
    style: 'city',
    roadHalf: 7,
  },
  {
    id: 'coral',
    name: 'Golden Beach',
    x: -2700,
    z: 1900,
    cols: 6,
    rows: 4,
    block: 96,
    style: 'beach',
    roadHalf: 6,
  },
  {
    id: 'north',
    name: 'Vorino',
    x: -500,
    z: -3350,
    cols: 5,
    rows: 3,
    block: 92,
    style: 'village',
    roadHalf: 5.5,
  },
  {
    id: 'highfarm',
    name: 'Eleonas',
    x: 2650,
    z: 350,
    cols: 3,
    rows: 2,
    block: 110,
    style: 'village',
    roadHalf: 5.5,
  },
  {
    id: 'palms',
    name: 'Foinikas',
    x: -2950,
    z: -900,
    cols: 4,
    rows: 3,
    block: 96,
    style: 'suburb',
    roadHalf: 5.5,
  },
  {
    id: 'livadi',
    name: 'Livadi',
    x: 1900,
    z: 1950,
    cols: 5,
    rows: 3,
    block: 96,
    style: 'town',
    roadHalf: 5.5,
  },
  {
    id: 'ammoudi',
    name: 'Ammoudi',
    x: 1900,
    z: 2920,
    cols: 5,
    rows: 3,
    block: 96,
    style: 'town',
    roadHalf: 5.5,
  },
  {
    id: 'skala',
    name: 'Skala',
    x: 1650,
    z: -3180,
    cols: 4,
    rows: 3,
    block: 96,
    style: 'town',
    roadHalf: 5.5,
  },
  {
    id: 'kampos',
    name: 'Kampos',
    x: -2350,
    z: 780,
    cols: 4,
    rows: 3,
    block: 96,
    style: 'town',
    roadHalf: 5.5,
  },
  {
    id: 'marathi',
    name: 'Marathi',
    x: 3580,
    z: -450,
    cols: 3,
    rows: 4,
    block: 96,
    style: 'town',
    roadHalf: 5.5,
  },
  {
    id: 'ampelos',
    name: 'Ampelos',
    x: 2100,
    z: -1200,
    cols: 4,
    rows: 3,
    block: 96,
    style: 'village',
    roadHalf: 5.5,
  },
  {
    id: 'pigi',
    name: 'Pigi',
    x: -1350,
    z: 1980,
    cols: 4,
    rows: 3,
    block: 96,
    style: 'suburb',
    roadHalf: 5.5,
  },
  {
    id: 'kalami',
    name: 'Kalami',
    x: -1350,
    z: 2920,
    cols: 4,
    rows: 3,
    block: 96,
    style: 'town',
    roadHalf: 5.5,
  },
  {
    id: 'pefki',
    name: 'Pefki',
    x: 200,
    z: -2620,
    cols: 4,
    rows: 3,
    block: 96,
    style: 'village',
    roadHalf: 5.5,
  },
  {
    id: 'aloni',
    name: 'Aloni',
    x: -2280,
    z: -1700,
    cols: 3,
    rows: 3,
    block: 96,
    style: 'village',
    roadHalf: 5.5,
  },
];
export const TOWNS = CITY ? REAL.towns : ISLAND_TOWNS;
/** The airstrip below Fort Kastro. It runs east to west; `half` is half its length, `width` half its width. */
export const RUNWAY = {x: CITY ? 1e6 : 2050, z: -1950, half: 330, width: 17}; // only the island's can be landed on; the cities' (strip.ts) are for taking off
/** Distance from the levelled ground around the airstrip, negative inside. */
export const runwayDistance = (x: number, z: number) =>
  Math.max(
    Math.abs(x - RUNWAY.x) - RUNWAY.half - 60,
    Math.abs(z - RUNWAY.z) - 75,
  );

export interface Site {
  id: string;
  name: string;
  x: number;
  z: number;
  model?: string;
  yaw: number;
  flat: number;
  icon: string;
}
const ISLAND_SITES: Site[] = [
  {
    id: 'depot',
    name: 'Pelekanos Express HQ',
    x: -300,
    z: 2400,
    model: 'depot',
    yaw: 0,
    flat: 0,
    icon: 'P',
  },
  {
    id: 'observatory',
    name: 'Thalassini Observatory',
    x: -1150,
    z: 330,
    model: 'observatory',
    yaw: 0,
    flat: 55,
    icon: 'O',
  },
  {
    id: 'farm',
    name: 'Drakos Estate',
    x: 2980,
    z: 640,
    model: 'barn',
    yaw: 0,
    flat: 80,
    icon: 'F',
  },
  {
    id: 'fort',
    name: 'Fort Kastro',
    x: 2850,
    z: -2150,
    model: 'bunker',
    yaw: 0,
    flat: 110,
    icon: 'H',
  },
  {
    id: 'airfield',
    name: 'Kastro Airfield',
    x: 2330,
    z: -1998,
    model: 'hangar',
    yaw: 0,
    flat: 0,
    icon: 'A',
  },
  {
    id: 'lighthouse',
    name: 'Vorino Lighthouse',
    x: -1250,
    z: -3780,
    model: 'lighthouse',
    yaw: 0,
    flat: 28,
    icon: 'L',
  },
  {
    id: 'spire1',
    name: 'Spire: Foinikas',
    x: -3250,
    z: 250,
    yaw: 0,
    flat: 45,
    icon: 'S',
  },
  {
    id: 'spire2',
    name: 'Spire: North Road',
    x: 900,
    z: -2750,
    yaw: 0,
    flat: 45,
    icon: 'S',
  },
  {
    id: 'spire3',
    name: 'Spire: Eastern Plain',
    x: 3300,
    z: 1500,
    yaw: 0,
    flat: 45,
    icon: 'S',
  },
  {
    id: 'landing',
    name: 'Landing Zone',
    x: 1350,
    z: 700,
    yaw: 0,
    flat: 150,
    icon: 'X',
  },
];
const base = hangar();
/** What each city adds to its own places: the airfield its people have cleared. */
const AIRFIELD: Site = {
  id: 'airfield',
  name: 'Makeshift Airfield',
  ...base,
  model: 'hangar',
  flat: 0,
  icon: 'A',
};
export const SITES: Site[] = CITY
  ? [
      ...byCity({
        athens: ATHENS_SITES,
        thessaloniki: THESSALONIKI_SITES,
        serres: SERRES_SITES,
        xanthi: XANTHI_SITES,
        istanbul: ISTANBUL_SITES,
        moscow: MOSCOW_SITES,
        tbilisi: TBILISI_SITES,
        dubai: DUBAI_SITES,
        mumbai: MUMBAI_SITES,
        shanghai: SHANGHAI_SITES,
        tokyo: TOKYO_SITES,
        sydney: SYDNEY_SITES,
        antarctica: ANTARCTICA_SITES,
        rio: RIO_SITES,
        sanfrancisco: SANFRANCISCO_SITES,
        newyork: NEWYORK_SITES,
        london: LONDON_SITES,
        paris: PARIS_SITES,
        capetown: CAPETOWN_SITES,
        nairobi: NAIROBI_SITES,
        cairo: CAIRO_SITES,
        harbour: HARBOUR_SITES,
        factory: FACTORY_SITES,
        capital: CAPITAL_SITES,
      }),
      AIRFIELD,
    ]
  : ISLAND_SITES;
/** Finds a site by name. In the cities the island's own are still known, for the island scenes and missions that share the code. */
export const site = (id: string): Site => {
  const s = SITES.find(v => v.id === id) ?? ISLAND_SITES.find(v => v.id === id);
  if (!s) throw new Error(`Unknown site "${id}"`);
  return s;
};

export const MOUNTAIN = {x: -650, z: -1000, radius: 1750, height: 620};

/** Rural roads as control points. `@town:col,row` snaps to a street corner, `@site` to a site's access point. */
export const RURAL_ROADS: {half: number; pts: (string | [number, number])[]}[] =
  [
    // Coastal ring
    {
      half: 6,
      pts: [
        '@port:0,5',
        [-900, 2620],
        [-1500, 2450],
        [-2000, 2150],
        '@coral:6,2',
      ],
    },
    {
      half: 6,
      pts: [
        '@coral:2,0',
        [-3000, 1250],
        [-3080, 700],
        [-3120, 270],
        [-3180, -200],
        '@palms:2,3',
      ],
    },
    {
      half: 6,
      pts: [
        '@palms:2,0',
        [-2950, -1450],
        [-2650, -2050],
        [-2200, -2600],
        [-1550, -3050],
        '@north:0,1',
      ],
    },
    {
      half: 6,
      pts: [
        '@north:5,1',
        [150, -3250],
        [650, -2950],
        [1050, -2820],
        [1700, -2700],
        [2350, -2450],
        [2700, -2230],
      ],
    },
    {
      half: 6,
      pts: [
        [2700, -2230],
        [3050, -1800],
        [3200, -1150],
        [3000, -450],
        '@highfarm:2,0',
      ],
    },
    {
      half: 6,
      pts: [
        '@highfarm:2,2',
        [2800, 760],
        [3050, 1050],
        [3180, 1480],
        [2900, 2000],
        [2300, 2350],
        [1600, 2450],
        '@port:13,4',
      ],
    },
    // Interior
    {
      half: 5.5,
      pts: [
        '@port:6,0',
        [420, 1650],
        [700, 1200],
        [1180, 760],
        [1650, 520],
        [2100, 420],
        '@highfarm:0,1',
      ],
    },
    {
      half: 5,
      pts: [
        '@port:2,0',
        [-420, 1650],
        [-700, 1200],
        [-1000, 800],
        [-1130, 400],
      ],
    },
    {
      half: 5,
      pts: [
        [-1130, 400],
        [-1700, 450],
        [-2300, 380],
        [-2800, 420],
        [-3080, 700],
      ],
    },
    {
      half: 5,
      pts: [
        [1180, 760],
        [1250, 100],
        [1350, -700],
        [1200, -1500],
        [1150, -2200],
        [1050, -2820],
      ],
    },
    // Spurs
    {half: 4.5, pts: ['@north:0,3', [-950, -3400], [-1180, -3720]]},
    {
      half: 4.5,
      pts: [
        [2800, 760],
        [2940, 700],
      ],
    },
    {
      half: 4.5,
      pts: [
        [2700, -2230],
        [2560, -2060],
        [2440, -1960],
      ],
    },
    // The smaller towns
    {half: 5, pts: [[1600, 2450], [1560, 2280], '@livadi:0,3']},
    {half: 5, pts: ['@livadi:3,0', [1980, 1450], [2020, 1000], [2100, 420]]},
    {half: 5, pts: [[1600, 2450], [1640, 2620], '@ammoudi:0,0']},
    {half: 5, pts: ['@ammoudi:5,0', [2260, 2580], [2300, 2350]]},
    {half: 5, pts: [[1700, -2700], [1680, -2880], '@skala:2,3']},
    {half: 5, pts: [[-2300, 380], [-2320, 500], '@kampos:2,0']},
    {half: 5, pts: ['@kampos:0,2', [-2780, 1020], [-3000, 1250]]},
    {half: 5, pts: [[3000, -450], [3220, -440], '@marathi:0,2']},
    {half: 5, pts: [[1200, -1500], [1550, -1360], '@ampelos:0,1']},
    {half: 5, pts: ['@ampelos:4,1', [2650, -1450], [3050, -1800]]},
    {half: 5, pts: [[-1500, 2450], [-1470, 2280], '@pigi:1,3']},
    {half: 5, pts: ['@pigi:3,0', [-1130, 1520], [-700, 1200]]},
    {half: 5, pts: [[-900, 2620], [-1080, 2700], '@kalami:3,0']},
    {half: 5, pts: [[150, -3250], [190, -2980], '@pefki:2,0']},
    {half: 5, pts: [[-2650, -2050], [-2540, -1760], '@aloni:0,2']},
  ];

export const townOrigin = (t: Town) => ({
  x: t.x - (t.cols * t.block) / 2,
  z: t.z - (t.rows * t.block) / 2,
});
export const townById = (id: string): Town => {
  const t = ISLAND_TOWNS.find(v => v.id === id);
  if (!t) throw new Error(`Unknown town "${id}"`);
  return t;
};
export const cornerOf = (
  id: string,
  col: number,
  row: number,
): [number, number] => {
  const t = townById(id),
    o = townOrigin(t);
  return [o.x + col * t.block, o.z + row * t.block];
};
/** Signed distance (negative inside) from a point to a town's rectangle. */
export const townDistance = (t: Town, x: number, z: number) =>
  Math.max(
    Math.abs(x - t.x) - (t.cols * t.block) / 2,
    Math.abs(z - t.z) - (t.rows * t.block) / 2,
  );

export function placeName(x: number, z: number): string {
  if (CITY) return REAL.place(x, z);
  for (const t of TOWNS) if (townDistance(t, x, z) < 60) return t.name;
  if (runwayDistance(x, z) < 0) return 'Kastro Airfield';
  for (const s of SITES)
    if (Math.hypot(s.x - x, s.z - z) < 170 && !s.id.startsWith('spire'))
      return s.name;
  if (Math.hypot(x - MOUNTAIN.x, z - MOUNTAIN.z) < 1300) return 'Mount Aetos';
  if (Math.hypot(x, z) > 4500) return 'Aegean Sea';
  return x > 1200
    ? 'Eastern Plain'
    : x < -1600
      ? 'West Coast'
      : z < -1500
        ? 'North Woods'
        : 'Central Valley';
}

/** Pelekanos drop boxes: save, heal, shop, side jobs and fast travel. */
const ISLAND_BOXES: {
  id: string;
  name: string;
  x: number;
  z: number;
  yaw: number;
}[] = [
  {id: 'hq', name: 'Pelekanos HQ', x: -272, z: 2439, yaw: 0},
  {id: 'downtown', name: 'Chora Square', x: 312, z: 2558.9, yaw: 0},
  {id: 'coral', name: 'Golden Beach', x: -2664, z: 1908, yaw: 0},
  {id: 'palms', name: 'Foinikas', x: -2890, z: -1035, yaw: 0},
  {id: 'north', name: 'Vorino', x: -488, z: -3295, yaw: 0},
  {id: 'highfarm', name: 'Eleonas', x: 2662, z: 358, yaw: 0},
  {id: 'observatory', name: 'Observatory Road', x: -1118, z: 405, yaw: -1.57},
  {id: 'fort', name: 'Fort Kastro', x: 2755, z: -2205, yaw: 0.6},
  {id: 'valley', name: 'Valley Junction', x: 1190, z: 778, yaw: 0},
  {id: 'livadi', name: 'Livadi', x: 1914, z: 1909.6, yaw: 0},
  {id: 'ammoudi', name: 'Ammoudi', x: 1914, z: 2879.6, yaw: 0},
  {id: 'skala', name: 'Skala', x: 1712, z: -3220.4, yaw: 0},
  {id: 'kampos', name: 'Kampos', x: -2288, z: 739.6, yaw: 0},
  {id: 'marathi', name: 'Marathi', x: 3594, z: -442.4, yaw: 0},
  {id: 'airfield', name: 'Kastro Airfield', x: 2392, z: -1978, yaw: 1.57},
];
export const MAILBOXES = CITY ? REAL.boxes : ISLAND_BOXES;
/** Sidewalk spot halfway along the street running east from a town corner. */
export function doorstep(
  town: string,
  col: number,
  row: number,
): [number, number] {
  if (CITY && REAL.towns.some(t => t.id === town))
    return REAL.door(town, col, row);
  const [x, z] = cornerOf(town, col, row),
    t = townById(town);
  return [x + t.block / 2, z + t.roadHalf + 2];
}

/** Chapels that stand alone in the country, and the row of windmills above Chora. */
export const CHAPELS = [
  [-3085, 1180],
  [-1290, -3700],
  [2120, 380],
  [-860, 2690],
  [662, 1300],
] as const;
export const MILLS = [0, 1, 2, 3, 4].map(
  i => [-560 - i * 34, 1990 - i * 14] as const,
);
