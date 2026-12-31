import {
  AirStage,
  AlienKind,
  DeckPlace,
  HeroId,
  RegionId,
  Supply,
  WeaponId,
} from '../core/enums.ts';
import {
  ATHENS,
  LIFTOFF,
  PARTY,
  CITY,
  FIRST,
  REGION,
  byCity,
  local,
} from '../config.ts';
import {expected} from '../core/ranks.ts';
import {ARRIVE, ATHENS_MISSIONS, HOME} from './missions.athens.ts';
import {OVEN, SERRES_MISSIONS, STATION} from './missions.serres.ts';
import {BAND, CLOCK, XANTHI_MISSIONS} from './missions.xanthi.ts';
import {
  CAPITAL_MISSIONS,
  FACTORY_MISSIONS,
  HARBOUR_MISSIONS,
  HOME_MISSIONS,
  LIFTOFF_MISSIONS,
  STARTS,
} from './missions.finale.ts';
import {PYRAMIDS_ROAD, CAIRO_MISSIONS, ROOFTOP} from './missions.cairo.ts';
import {CITY_SQUARE, NAIROBI_MISSIONS, CLINIC} from './missions.nairobi.ts';
import {
  PARADE_GROUND,
  CAPETOWN_MISSIONS,
  NOON_GUN,
} from './missions.capetown.ts';
import {OBELISK, PARIS_MISSIONS, COLETTE} from './missions.paris.ts';
import {COLUMN, LONDON_MISSIONS, CLOCKTOWER} from './missions.london.ts';
import {LAWN, NEWYORK_MISSIONS, BENEATH} from './missions.newyork.ts';
import {
  ROTUNDA,
  SANFRANCISCO_MISSIONS,
  TURNTABLE,
} from './missions.sanfrancisco.ts';
import {RED_BEACH, RIO_MISSIONS, SAMBA} from './missions.rio.ts';
import {ICE_YARD, ANTARCTICA_MISSIONS, RIDGE} from './missions.antarctica.ts';
import {WHARF, SYDNEY_MISSIONS, HYDE_PARK} from './missions.sydney.ts';
import {DOG, TOKYO_MISSIONS, SHRINE} from './missions.tokyo.ts';
import {PROMENADE, SHANGHAI_MISSIONS, TOWER_FOOT} from './missions.shanghai.ts';
import {COURT, GATE as QUAYSIDE, MUMBAI_MISSIONS} from './missions.mumbai.ts';
import {CARPARK, CRANE_FOOT, DUBAI_MISSIONS} from './missions.dubai.ts';
import {FREEDOM, POST, TBILISI_MISSIONS} from './missions.tbilisi.ts';
import {CLOCK_M, MOSCOW_MISSIONS, PARK} from './missions.moscow.ts';
import {GALATA, ISTANBUL_MISSIONS, SQUARE_B} from './missions.istanbul.ts';
import {
  SQUARE,
  THESSALONIKI_MISSIONS,
  WHITE_TOWER,
} from './missions.thessaloniki.ts';
import type {SaveData} from '../core/save.ts';
import {MAILBOXES, doorstep, site} from '../world/layout.ts';
import type {Recipient} from '../entities/customers.ts';
import type {SquadOrder} from '../entities/squad.ts';
import type {PickupKind} from '../combat/pickups.ts';
import type {SceneId} from './cutscenes.ts';
import type lines from './lines.json';
import {PAD} from '../world/hullPad.ts';
import {BACKUPS, DECK} from '../world/shipDeck.ts';

export type LineId = keyof typeof lines;
type At = readonly [number, number];
export type Wave = Partial<Record<AlienKind, number>>;

/** The mission language. Each step is plain data; MissionRunner interprets it, tests validate it. */
export type Step =
  | {do: 'say'; lines: LineId[]}
  | {do: 'wait'; s: number}
  | {do: 'time'; hour: number; run?: boolean}
  /** Up the outside of the Needle, with a fight at every stop: height in metres, and who waits there. */
  | {
      do: 'climb';
      stops: [y: number, wave: Wave][];
      text: string;
      lines?: LineId[];
      hint?: string;
    }
  /** Over the half bridge and the river, in the van. */
  | {do: 'leap'; text: string; lines?: LineId[]; hint?: string}
  /** Out of the sky and into space, or back. */
  | {do: 'orbit'; on: boolean}
  | {
      do: 'light';
      from: number;
      to: number;
      wave: Wave;
      every: number;
      text: string;
      lines?: LineId[];
      hint?: string;
    }
  /** Beside the runaway train, until its clamps are gone. */
  | {
      do: 'train';
      every: number;
      wave: Wave;
      text: string;
      lines?: LineId[];
      hint?: string;
    }
  | {do: 'invasion'; level: number; patrols?: boolean}
  | {do: 'music'; song: string}
  | {do: 'spawn'; vehicle: string; at: At; yaw: number; tag: string}
  /** Time stands still round a spindle, and these aliens with it. */
  | {do: 'still'; id: string; at: At; r: number; wave: Wave}
  /** Break the spindles, and deal with whatever goes on living then. */
  | {do: 'unwind'; ids: string[]; text: string; lines?: LineId[]; hint?: string}
  | {do: 'pickup'; items: [PickupKind, number, number][]}
  | {do: 'give'; weapon?: WeaponId; grenades?: number; cash?: number}
  | {
      do: 'enter';
      tag: string;
      text: string;
      hint?: string;
      /** Already waiting beside it. */ raid?: {wave: Wave; at: At}[];
    }
  | {
      do: 'goto';
      at: At;
      r: number;
      text: string;
      /** No marker and no route: the text says the way. This line gives it away in the end. */ ask?: LineId;
      onFoot?: boolean;
      /** Ties the line to this roof, counted from 1. */ rope?: number;
      /** Already waiting along the way. */ raid?: {wave: Wave; at: At}[];
      timer?: number;
      lines?: LineId[];
      hint?: string;
      ambush?: Wave;
      /** They listen: whoever is loud on the way brings this down on them. */ hush?: Wave;
      /** The other way round: it has to stay loud. */ din?: true;
    }
  | {
      do: 'deliver';
      at: At;
      text: string;
      tip: number;
      ask?: LineId;
      item?: 'parcel' | 'beacon' | 'letter';
      timer?: number;
      lines?: LineId[];
      hint?: string;
      /** Who takes the parcel at the door. */ to?: Recipient;
    }
  | {
      do: 'waves';
      at: At;
      list: Wave[];
      text: string;
      lines?: LineId[];
      hint?: string;
      squad?: SquadOrder;
    }
  | {
      do: 'defend';
      at: At;
      r: number;
      seconds: number;
      wave: Wave;
      every: number;
      text: string;
      squad?: SquadOrder;
    }
  | {
      do: 'destroy';
      ids: string[];
      text: string;
      guard: Wave;
      lines: LineId[];
      hint?: string;
      /** Arrives at every target. */ squad: SquadOrder;
    }
  | {
      do: 'escape';
      from: At;
      r: number;
      seconds: number;
      text: string;
      lines?: LineId[];
    }
  /** Get the jet off the runway. */
  /** A battle in the jet: against the shield, the core, or the last alien fighters. */
  | {
      do: 'airstrike';
      stage: AirStage;
      text: string;
      lines?: {stop?: LineId; half?: LineId; core?: LineId};
      hint?: string;
      /** Against the second ship, out at sea. */ far?: true;
    }
  | {do: 'wall'}
  /** Onto the hull of the mothership, inside it, or off it again. */
  | {do: 'aboard'; place: DeckPlace | null}
  /** Paris: the story goes on with the other of the two, wherever they are. */
  | {do: 'other'; at: At; yaw: number; text: string}
  /** Break the backup generators in the reactor hall. Each one lost brings the next wave. */
  | {
      do: 'sabotage';
      ids: readonly string[];
      text: string;
      waves: Wave[];
      at: At;
      hint?: string;
    }
  /** Pick something up by hand. Sets a flag. */
  | {do: 'take'; at: At; flag: string; prompt: string; text: string}
  /** Out of the sky by parachute, over a place. */
  | {do: 'drop'; at: At; yaw: number; up: number; text: string; hint?: string}
  /** Bring the jet down on the runway. */
  | {do: 'land'; text: string; hint?: string}
  | {do: 'scene'; id: SceneId}
  /** `at` fixes where a retry starts; without it, wherever the player stood. */
  /** With `phase` it is also saved to disk and listed in the menu, for missions with several parts. */
  | {do: 'checkpoint'; at?: At; yaw?: number; phase?: string};

export interface Mission {
  /** Where the story goes on by itself, without a flight. */ onward?: RegionId;
  id: string;
  title: string;
  brief: string;
  start?: {at: At; text: string};
  steps: Step[];
  reward: number;
}

const depot = site('depot'),
  obs = site('observatory'),
  farm = site('farm'),
  fort = site('fort'),
  landing = site('landing'),
  airfield = site('airfield'),
  light = site('lighthouse');
const YARD: At = [depot.x + 6, depot.z + 30],
  GATE: At = [fort.x - 78, fort.z - 45],
  KEEP: At = [light.x + 18, light.z + 35],
  WOODS: At = [560, -2440],
  CAMP: At = [720, -2330];
/** The quay of Chora, where the boat to Athens waits. */
export const QUAY: At = [300, 2990];

export const ISLAND_MISSIONS: Mission[] = [
  {
    id: 'm1',
    title: 'Forty Parcels',
    brief: 'A perfectly normal Friday.',
    reward: 60,
    steps: [
      {do: 'time', hour: 8.4},
      {do: 'music', song: 'radio_sunny'},
      {
        do: 'spawn',
        vehicle: 'van',
        at: [depot.x - 6, depot.z + 26],
        yaw: Math.PI / 2,
        tag: 'van',
      },
      {do: 'scene', id: 'intro'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['m1_hi']},
      {
        do: 'enter',
        tag: 'van',
        text: 'Get in the Pelekanos van',
        hint: '[W][A][S][D] walk   [Shift] run   [Mouse] look   [E] enter vehicle',
      },
      {do: 'say', lines: ['m1_dora', 'm1_wheels']},
      {
        do: 'deliver',
        at: doorstep('port', 2, 4),
        tip: 30,
        text: 'Deliver the first parcel',
        to: {
          model: 'ped_tweed_m',
          role: 'civ_m',
          line: 'd_reel',
          hello: 'g_reel',
        },
        lines: ['m1_drop1'],
        hint: '[W] accelerate   [S] brake   [Space] handbrake   [Right mouse] first person   [E] get out and carry the parcel',
      },
      {do: 'say', lines: ['m1_done1']},
      {
        do: 'deliver',
        at: doorstep('port', 4, 6),
        tip: 35,
        text: 'Deliver the second parcel',
        to: {
          model: 'ped_green_f',
          role: 'civ_f',
          line: 'd_price',
          hello: 'g_price',
        },
        lines: ['m1_talk', 'm1_talk2'],
        hint: 'Bumps damage parcels. Condition decides your tip.',
      },
      {
        do: 'deliver',
        at: doorstep('port', 6, 3),
        tip: 40,
        text: 'Deliver the last parcel',
        to: {
          model: 'ped_suit_m',
          role: 'civ_m',
          line: 'd_wedding',
          hello: 'g_wedding',
        },
        hint: '[M] opens the map. Click it to set a waypoint.',
      },
      {do: 'goto', at: YARD, r: 12, text: 'Drive back to Pelekanos HQ'},
      {do: 'say', lines: ['m1_end']},
    ],
  },
  {
    id: 'm2',
    title: 'Rush Hour',
    brief: 'One cake. One bike. Thirty-five degrees in the shade.',
    start: {at: YARD, text: 'Ask Dora for the next job at Pelekanos HQ'},
    reward: 120,
    steps: [
      {do: 'time', hour: 12.5},
      {
        do: 'spawn',
        vehicle: 'bike',
        at: [depot.x + 16, depot.z + 28],
        yaw: Math.PI / 2,
        tag: 'bike',
      },
      {do: 'checkpoint'},
      {do: 'say', lines: ['m2_dora']},
      {do: 'enter', tag: 'bike', text: 'Get on the bike'},
      {
        do: 'deliver',
        at: doorstep('coral', 3, 2),
        tip: 120,
        timer: 190,
        text: 'Deliver the cake to Golden Beach',
        to: {
          model: 'ped_suit_f',
          role: 'civ_f',
          line: 'd_cake',
          hello: 'g_cake',
        },
        lines: ['m2_go'],
        hint: 'Bikes are fast and fragile. Lean into corners with [Space].',
      },
      {do: 'say', lines: ['m2_end']},
      {do: 'wait', s: 2.5},
      {do: 'scene', id: 'signal'},
    ],
  },
  {
    id: 'm3',
    title: 'Signature Required',
    brief: 'It is humming.',
    start: {at: YARD, text: 'Pick up the last job at Pelekanos HQ'},
    reward: 0,
    steps: [
      {do: 'time', hour: 16.6},
      {do: 'music', song: 'radio_lofi'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['m3_dora']},
      {do: 'enter', tag: 'van', text: 'Get in the van'},
      {
        do: 'deliver',
        at: [obs.x + 12, obs.z + 32],
        tip: 0,
        item: 'beacon',
        text: 'Deliver the crate to the observatory',
        to: {
          model: 'ped_tweed_m',
          role: 'prof',
          line: 'm3_prof',
          hello: 'g_prof',
        },
        lines: ['m3_hum', 'm3_hum2'],
        hint: 'Take the mountain road. The gold line on the radar is your route.',
      },
      {do: 'wait', s: 2},
      {do: 'scene', id: 'arrival'},
      {do: 'say', lines: ['m3_sky', 'm3_news']},
      {do: 'wait', s: 3},
    ],
  },
  {
    id: 'm4',
    title: 'First Contact',
    brief: 'We are couriers. We are not trained for this.',
    reward: 150,
    steps: [
      {do: 'invasion', level: 1},
      {do: 'time', hour: 18.3},
      {do: 'music', song: 'combat'},
      {
        do: 'spawn',
        vehicle: 'police',
        at: [obs.x + 38, obs.z + 52],
        yaw: 2.2,
        tag: 'patrol',
      },
      {
        do: 'pickup',
        items: [
          [WeaponId.Rifle, obs.x + 34, obs.z + 48],
          [Supply.Medkit, obs.x + 30, obs.z + 56],
          [Supply.Ammo, obs.x + 26, obs.z + 52],
        ],
      },
      {do: 'checkpoint'},
      {do: 'say', lines: ['m4_pods', 'm4_gun']},
      {
        do: 'goto',
        at: [obs.x + 34, obs.z + 48],
        r: 2,
        onFoot: true,
        text: 'Grab the rifle by the patrol car',
      },
      {
        do: 'waves',
        at: [obs.x + 10, obs.z + 75],
        list: [{grunt: 3}, {grunt: 3, drone: 2}],
        text: 'Fight off the landing party',
        lines: ['m4_first'],
        hint: '[Right mouse] aim   [Left mouse] shoot   [R] reload   [C] roll   Aim high for weak points',
      },
      {do: 'wait', s: 2},
      {do: 'scene', id: 'recruit'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['m4_dora']},
      {
        do: 'goto',
        at: [depot.x + 10, depot.z + 42],
        r: 22,
        text: 'Get back to Pelekanos HQ',
        hint: 'You may borrow any car now. Your partner shoots from the passenger seat; [Tab] swaps heroes, so you can take the gun.',
        ambush: {drone: 2, grunt: 1},
      },
      {do: 'checkpoint'},
      {
        do: 'waves',
        at: [depot.x + 10, depot.z + 60],
        list: [{grunt: 4}, {grunt: 2, brute: 1}],
        text: 'Clear the depot yard',
        squad: {n: 3, who: 'army', lead: true},
        hint: '[Q] Overdrive: when the Bond meter is full, time slows and ammo is free',
      },
      {do: 'say', lines: ['m4_end', 'm4_bye']},
      {do: 'wait', s: 2},
      {do: 'give', grenades: 3, cash: 0},
      {do: 'scene', id: 'training'},
      {do: 'invasion', level: 1, patrols: true},
      {do: 'music', song: 'dread'},
    ],
  },
  {
    id: 'm5',
    title: 'Care Package',
    brief: 'Neither rain, nor snow, nor plasma fire.',
    start: {at: GATE, text: 'Load the supplies at the gate of Fort Kastro'},
    reward: 300,
    steps: [
      {do: 'time', hour: 7},
      {do: 'checkpoint'},
      {do: 'say', lines: ['m5_sgt', 'm5_go']},
      {do: 'enter', tag: 'van', text: 'Get in the van'},
      {
        do: 'goto',
        at: [farm.x - 50, farm.z + 62],
        r: 16,
        text: 'Drive the supplies to the Drakos estate',
        lines: ['b_drive'],
        ambush: {drone: 3},
        hint: '[G] throws grenades. Orange drop boxes save, heal, sell upgrades and fast travel.',
      },
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, farm.x - 40, farm.z + 44],
          [Supply.Medkit, farm.x - 36, farm.z + 48],
          [WeaponId.Shotgun, farm.x - 44, farm.z + 50],
          [Supply.Armor, farm.x - 32, farm.z + 42],
        ],
      },
      {do: 'checkpoint'},
      {do: 'say', lines: ['m5_arrive']},
      {do: 'music', song: 'battle'},
      {
        do: 'defend',
        at: [farm.x - 30, farm.z + 45],
        r: 60,
        seconds: 75,
        wave: {grunt: 3, brute: 1},
        every: 17,
        text: 'Hold the estate',
        squad: {n: 4, who: 'locals'},
      },
      {do: 'give', weapon: WeaponId.Launcher},
      {do: 'say', lines: ['m5_end']},
      {do: 'music', song: 'dread'},
    ],
  },
  {
    id: 'm6',
    title: 'Return to Sender',
    brief: 'Three spires feed the shield. Any order.',
    reward: 500,
    steps: [
      {do: 'wait', s: 5},
      {do: 'checkpoint'},
      {do: 'say', lines: ['m6_prof', 'm6_go']},
      {
        do: 'destroy',
        ids: ['spire1', 'spire2', 'spire3'],
        guard: {grunt: 3, walker: 1, drone: 2},
        text: 'Destroy the spires',
        squad: {n: 4, who: 'army'},
        lines: ['m6_one', 'm6_two', 'm6_end'],
        hint: 'Explosives hurt spires most. The Loud Parcel launcher is [4].',
      },
      {do: 'give', weapon: WeaponId.Arc},
      {do: 'wait', s: 3},
    ],
  },
  {
    id: 'm7',
    title: 'Special Handling',
    brief: 'Put the crate and the warhead together.',
    start: {at: GATE, text: 'Meet Sergeant Drakos at Fort Kastro'},
    reward: 600,
    steps: [
      {do: 'time', hour: 20.2},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, fort.x - 10, fort.z + 22],
          [Supply.Medkit, fort.x + 4, fort.z + 24],
          [Supply.Armor, fort.x + 14, fort.z + 22],
          [Supply.Grenade, fort.x - 18, fort.z + 24],
          [Supply.Ammo, fort.x + 22, fort.z + 24],
        ],
      },
      {do: 'checkpoint'},
      {do: 'say', lines: ['m7_sgt', 'm7_idea']},
      {do: 'goto', at: [fort.x, fort.z + 30], r: 14, text: 'Get to the bunker'},
      {do: 'say', lines: ['m7_hold']},
      {do: 'music', song: 'battle'},
      {
        do: 'defend',
        at: [fort.x, fort.z + 30],
        r: 70,
        seconds: 90,
        wave: {grunt: 3, drone: 2, walker: 1},
        every: 20,
        text: 'Protect the bunker while the bomb is armed',
        squad: {n: 5, who: 'army', lead: true},
      },
      {do: 'checkpoint', at: [fort.x, fort.z + 30], yaw: 0},
      {do: 'say', lines: ['m7_titan']},
      {
        do: 'waves',
        at: [fort.x + 5, fort.z + 90],
        list: [{titan: 1, grunt: 2}],
        text: 'Bring down the Titan',
        squad: {n: 4, who: 'army'},
      },
      {do: 'say', lines: ['m7_end']},
      {do: 'music', song: 'dread'},
      {do: 'wait', s: 3},
    ],
  },
  {
    id: 'm8',
    title: 'Cash on Delivery',
    brief: 'One bomb. One beam. No returns.',
    reward: 1000,
    steps: [
      {do: 'time', hour: 5.6},
      {do: 'checkpoint'},
      {do: 'enter', tag: 'van', text: 'The bomb is in the van. Get in.'},
      {do: 'say', lines: ['m8_start', 'm8_love']},
      {
        do: 'goto',
        at: [landing.x + 95, landing.z + 20],
        r: 45,
        text: 'Drive the bomb to the landing zone',
        ambush: {drone: 3, walker: 1},
      },
      {do: 'checkpoint'},
      {do: 'say', lines: ['m8_near']},
      {do: 'music', song: 'battle'},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, landing.x + 70, landing.z + 24],
          [Supply.Medkit, landing.x + 74, landing.z + 14],
          [Supply.Grenade, landing.x + 66, landing.z + 16],
        ],
      },
      {
        do: 'waves',
        at: [landing.x + 10, landing.z + 5],
        list: [
          {grunt: 4, walker: 1},
          {brute: 2, drone: 3},
        ],
        text: 'Clear a path to the beam',
        squad: {n: 5, who: 'army', lead: true},
      },
      {do: 'checkpoint'},
      {
        do: 'deliver',
        at: [landing.x, landing.z],
        tip: 0,
        item: 'beacon',
        text: 'Carry the bomb into the light',
      },
      {do: 'say', lines: ['m8_place', 'm8_run']},
      {
        do: 'escape',
        from: [landing.x, landing.z],
        r: 105,
        seconds: 26,
        text: 'RUN',
      },
      {do: 'scene', id: 'breach'},
      {do: 'music', song: 'dread'},
      {do: 'say', lines: ['br_3', 'br_4']},
      {do: 'wait', s: 2},
    ],
  },
  {
    id: 'm9',
    title: 'Last Delivery',
    brief: 'By air mail.',
    start: {
      at: [airfield.x + 8, airfield.z + 30],
      text: 'Get to the airfield below Fort Kastro',
    },
    reward: 0,
    steps: [
      {do: 'time', hour: 7.4},
      {do: 'checkpoint', at: [airfield.x + 8, airfield.z + 26], yaw: -0.6},
      {do: 'scene', id: 'departure'},
      {do: 'checkpoint', at: [airfield.x + 8, airfield.z + 26]},
      {do: 'music', song: 'combat'},
      // 1. without a laser the shield cannot be broken: back down, and up again with one
      {
        do: 'airstrike',
        stage: AirStage.Probe,
        text: 'Attack the shield generators on top of the mothership',
        lines: {stop: 'm9_stop'},
        hint: '[1] cannon   [2] rockets   [Left mouse] fire   [Shift] afterburner',
      },
      {do: 'say', lines: ['m9_back']},
      {do: 'checkpoint', at: [airfield.x + 8, airfield.z + 26]},
      {
        do: 'land',
        text: 'Land at Kastro Airfield',
        hint: '[S] slow down and come in low over the runway. The wheels come out by themselves.',
      },
      {do: 'scene', id: 'refit'},
      {
        do: 'checkpoint',
        at: [airfield.x + 8, airfield.z + 26],
        phase: 'A laser for the jet',
      },
      {do: 'music', song: 'combat'},
      {
        do: 'airstrike',
        stage: AirStage.Shield,
        text: 'Fly round the rim and destroy the shield generators on top',
        lines: {half: 'm9_half'},
        hint: 'The shield stops the jet, the cannon and rockets. The laser passes through:   [3] laser   [2] rockets   [1] cannon   [Left mouse] fire',
      },
      {do: 'scene', id: 'landing'},
      {do: 'aboard', place: DeckPlace.Inside},
      // 2. inside: the backup generators, and the plans
      {do: 'music', song: 'dread'},
      {
        do: 'pickup',
        items: [
          [Supply.Medkit, ...DECK.supplies[0]],
          [Supply.Ammo, ...DECK.supplies[1]],
          [Supply.Armor, ...DECK.supplies[2]],
          [Supply.Ammo, ...DECK.supplies[3]],
          [Supply.Grenade, ...DECK.supplies[4]],
        ],
      },
      {
        do: 'checkpoint',
        at: DECK.arrive,
        yaw: 0,
        phase: 'Inside the mothership',
      },
      {do: 'say', lines: ['md_1', 'md_2']},
      {
        do: 'goto',
        at: DECK.gate,
        r: 7,
        onFoot: true,
        text: 'Find the reactor hall',
      },
      {do: 'music', song: 'combat'},
      {
        do: 'sabotage',
        ids: BACKUPS,
        at: DECK.hall,
        waves: [
          {grunt: 4, drone: 1},
          {grunt: 3, drone: 2},
          {grunt: 2, brute: 1},
        ],
        text: 'Destroy the backup generators',
        hint: 'Shoot the glowing generators. Grenades and the launcher hurt them most.',
      },
      {do: 'checkpoint', at: [DECK.hall[0], DECK.hall[1] + 34], yaw: 0},
      {do: 'say', lines: ['md_3']},
      {
        do: 'take',
        at: DECK.plans,
        flag: 'plans',
        prompt: '[E] Take the plans',
        text: 'Steal the plans from the vault',
      },
      {do: 'say', lines: ['md_4', 'md_5']},
      // 3. back to the jet
      {
        do: 'checkpoint',
        at: DECK.plans,
        yaw: Math.PI,
        phase: 'Escape with the plans',
      },
      {
        do: 'goto',
        at: DECK.lift,
        r: 3.4,
        onFoot: true,
        text: 'Fight your way back to the lift',
        raid: [
          {wave: {grunt: 3, drone: 1}, at: DECK.hall},
          {wave: {grunt: 2, brute: 1}, at: DECK.hangar},
        ],
      },
      {do: 'scene', id: 'lift'},
      {do: 'aboard', place: DeckPlace.Hull},
      {do: 'spawn', vehicle: 'jet', at: PAD.jet, yaw: PAD.out, tag: 'jet'},
      {do: 'checkpoint', at: PAD.exit, yaw: Math.PI},
      {
        do: 'enter',
        tag: 'jet',
        text: 'Get to the jet',
        raid: [{wave: {grunt: 2, drone: 2}, at: PAD.fight}],
      },
      {do: 'scene', id: 'launch'},
      {do: 'aboard', place: null},
      // 4. the core
      {
        do: 'checkpoint',
        at: [airfield.x + 8, airfield.z + 26],
        phase: 'The core',
      },
      {do: 'music', song: 'combat'},
      {
        do: 'airstrike',
        stage: AirStage.Core,
        text: 'Destroy the core under the mothership',
        lines: {core: 'm9_core'},
        hint: '[1] cannon   [2] rockets   [3] laser   [Left mouse] fire   [Shift] afterburner',
      },
      {do: 'music', song: 'finale'},
      {do: 'scene', id: 'shipfall'},
      // 5. the last of them
      {
        do: 'checkpoint',
        at: [airfield.x + 8, airfield.z + 26],
        phase: 'The last alien jets',
      },
      {do: 'music', song: 'combat'},
      {do: 'say', lines: ['mf_1']},
      {
        do: 'airstrike',
        stage: AirStage.Fighters,
        text: 'Shoot down the last alien jets',
        hint: 'Rockets lock on by themselves: keep the target near the crosshair.   [2] rockets   [1] cannon',
      },
      {do: 'music', song: 'finale'},
      {do: 'say', lines: ['mf_2', 'mf_3']},
      // 6. home
      {
        do: 'checkpoint',
        at: [airfield.x + 8, airfield.z + 26],
        phase: 'Coming home',
      },
      {
        do: 'land',
        text: 'Land at Kastro Airfield',
        hint: '[S] slow down and come in low over the runway. The wheels come out by themselves.',
      },
      {do: 'scene', id: 'debrief'},
      {do: 'invasion', level: 0},
      {do: 'give', cash: 5000},
      {do: 'wait', s: 1},
    ],
  },
  // After the war: what is left to deliver before the boat to Athens leaves.
  {
    id: 'm10',
    title: 'Dead Letters',
    brief: 'Undelivered since March.',
    start: {at: YARD, text: 'Dora has found one more bag at Pelekanos HQ'},
    reward: 200,
    steps: [
      {do: 'time', hour: 17.5},
      {do: 'music', song: 'farewell'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['m10_dora', 'm10_lead']},
      {do: 'enter', tag: 'van', text: 'Get in the van'},
      {
        do: 'deliver',
        at: doorstep('kalami', 1, 1),
        tip: 0,
        item: 'letter',
        text: 'Deliver the first letter to Kalami',
        to: {model: 'ped_green_f', role: 'civ_f', line: 'dl_1', hello: 'gl_1'},
      },
      {do: 'say', lines: ['m10_quiet', 'm10_next']},
      {do: 'checkpoint'},
      {
        do: 'deliver',
        at: doorstep('pigi', 2, 1),
        tip: 0,
        item: 'letter',
        text: 'Deliver the second letter to Pigi',
        to: {model: 'ped_tweed_m', role: 'civ_m', line: 'dl_2', hello: 'gl_2'},
      },
      {do: 'say', lines: ['m10_last', 'm10_keep']},
      {do: 'wait', s: 3},
    ],
  },
  {
    id: 'm11',
    title: 'Night Mail',
    brief: 'The lighthouse has gone dark.',
    start: {
      at: doorstep('north', 1, 2),
      text: "Answer the sergeant's call in Vorino",
    },
    reward: 900,
    steps: [
      {do: 'time', hour: 22},
      {do: 'music', song: 'stealth'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['m11_sgt', 'm11_go']},
      {do: 'enter', tag: 'van', text: 'Get in the van'},
      {do: 'goto', at: KEEP, r: 15, text: 'Drive to the Vorino lighthouse'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['m11_dark', 'm11_mites']},
      {do: 'music', song: 'battle'},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, KEEP[0] + 5, KEEP[1] + 7],
          [Supply.Medkit, KEEP[0] - 4, KEEP[1] + 8],
          [Supply.Ammo, KEEP[0] + 9, KEEP[1] + 3],
        ],
      },
      {
        do: 'waves',
        at: [KEEP[0] + 26, KEEP[1] + 26],
        list: [{mite: 6}, {mite: 8, grunt: 2}],
        text: 'Stop the mites',
        lines: ['m11_boom'],
        hint: 'Mites explode when they reach you. Shoot one and it takes its friends along.',
      },
      {do: 'say', lines: ['m11_keeper']},
      {
        do: 'defend',
        at: KEEP,
        r: 42,
        seconds: 75,
        wave: {mite: 5, drone: 2},
        every: 17,
        text: 'Keep them away from the lighthouse door',
      },
      {do: 'checkpoint'},
      {do: 'say', lines: ['m11_lancer']},
      {
        do: 'waves',
        at: [KEEP[0] + 34, KEEP[1] + 34],
        list: [{lancer: 2, grunt: 2}],
        text: 'Bring down the lancers',
        hint: 'A pink line means a lancer is aiming. Move when it stops moving.',
      },
      {do: 'music', song: 'radio_lofi'},
      {do: 'say', lines: ['m11_end']},
      {do: 'wait', s: 3},
    ],
  },
  {
    id: 'm12',
    title: 'Hide and Seek',
    brief: 'Two patrols went in. Nobody heard a shot.',
    start: {
      at: doorstep('pefki', 1, 1),
      text: "Meet the sergeant's men in Pefki",
    },
    reward: 1200,
    steps: [
      {do: 'time', hour: 19.5},
      {do: 'music', song: 'stealth'},
      {do: 'checkpoint'},
      {do: 'say', lines: ['m12_sgt']},
      {
        do: 'goto',
        at: WOODS,
        r: 12,
        onFoot: true,
        text: 'Search the woods above Pefki',
        lines: ['m12_woods'],
        hint: 'Stalkers are almost invisible. Watch for the shimmer, and shoot it.',
      },
      {do: 'checkpoint'},
      {do: 'say', lines: ['m12_first']},
      {do: 'music', song: 'battle'},
      {
        do: 'waves',
        at: WOODS,
        list: [{stalker: 2}, {stalker: 3}],
        text: 'Fight what you cannot see',
      },
      {do: 'music', song: 'stealth'},
      {
        do: 'goto',
        at: CAMP,
        r: 14,
        onFoot: true,
        text: "Find the patrols' last camp",
      },
      {do: 'checkpoint'},
      {do: 'music', song: 'battle'},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, CAMP[0] + 4, CAMP[1] + 5],
          [Supply.Medkit, CAMP[0] - 5, CAMP[1] + 3],
          [Supply.Grenade, CAMP[0] + 2, CAMP[1] - 6],
        ],
      },
      {
        do: 'waves',
        at: CAMP,
        list: [
          {warden: 1, grunt: 4},
          {stalker: 3, lancer: 1},
        ],
        text: 'Clear the camp',
        lines: ['m12_ward'],
        hint: 'A Warden protects the others. Shoot it first: it floats above the dome.',
      },
      {do: 'music', song: 'farewell'},
      {
        do: 'take',
        at: CAMP,
        flag: 'tags',
        prompt: '[E] Take the dog tags',
        text: 'Take the dog tags',
      },
      {do: 'say', lines: ['m12_tags', 'm12_sgt2']},
      {do: 'wait', s: 3},
    ],
  },
  {
    id: 'm13',
    title: 'The Last Boat',
    brief: 'It leaves at first light.',
    start: {at: QUAY, text: 'Go down to the harbour of Chora'},
    reward: 2000,
    steps: [
      {do: 'time', hour: 5.6},
      {do: 'checkpoint'},
      {do: 'say', lines: ['m13_envoy', 'm13_hold']},
      {do: 'music', song: 'battle'},
      {
        do: 'pickup',
        items: [
          [Supply.Ammo, QUAY[0] + 5, QUAY[1] - 4],
          [Supply.Medkit, QUAY[0] - 5, QUAY[1] - 4],
          [Supply.Armor, QUAY[0] + 9, QUAY[1] - 5],
          [Supply.Ammo, QUAY[0] - 9, QUAY[1] - 5],
          [Supply.Grenade, QUAY[0], QUAY[1] - 6],
        ],
      },
      {
        do: 'defend',
        at: QUAY,
        r: 55,
        seconds: 85,
        wave: {grunt: 3, mite: 3, lancer: 1},
        every: 20,
        text: 'Hold the quay',
        squad: {n: 5, who: 'army', lead: true},
      },
      {do: 'checkpoint'},
      {do: 'music', song: 'titan'},
      {do: 'say', lines: ['m13_big']},
      {
        do: 'waves',
        at: [QUAY[0], QUAY[1] - 70],
        list: [{titan: 1, warden: 1}],
        text: 'Bring down the Titan',
        squad: {n: 5, who: 'army', lead: true},
        hint: 'A Warden protects the others. Shoot it first: it floats above the dome.',
      },
      {do: 'say', lines: ['m13_end']},
      {do: 'wait', s: 2},
      {do: 'scene', id: 'ferry'},
      {do: 'music', song: 'radio_lofi'},
    ],
  },
  // The boat cannot pass the plasma wall. Somebody has to open it, and from here on the couple travels by air.
  {
    id: 'm14',
    title: 'Air Mail',
    brief: 'There is a wall in the way.',
    start: {
      at: [airfield.x + 8, airfield.z + 30],
      text: 'Get to the airfield below Fort Kastro',
    },
    reward: 4000,
    steps: [
      {do: 'time', hour: 9.2},
      {do: 'checkpoint', at: [airfield.x + 8, airfield.z + 26], yaw: -0.6},
      {do: 'scene', id: 'departure'},
      {do: 'checkpoint', at: [airfield.x + 8, airfield.z + 26]},
      {do: 'music', song: 'combat'},
      {
        do: 'airstrike',
        stage: AirStage.Shield,
        far: true,
        text: 'Fly west to the second mothership and destroy its shield generators',
        hint: 'The shield stops the jet, the cannon and rockets. The laser passes through:   [3] laser   [2] rockets   [1] cannon   [Left mouse] fire',
      },
      {
        do: 'checkpoint',
        at: [airfield.x + 8, airfield.z + 26],
        phase: 'The core of the second mothership',
      },
      {
        do: 'airstrike',
        stage: AirStage.Core,
        far: true,
        text: 'Destroy the core under the second mothership',
        lines: {core: 'm14_core'},
        hint: '[1] cannon   [2] rockets   [3] laser   [Left mouse] fire   [Shift] afterburner',
      },
      {do: 'wall'},
      {do: 'music', song: 'finale'},
      {do: 'wait', s: 3},
      {do: 'say', lines: ['m14_open', 'm14_end']},
      {do: 'wait', s: 9},
      {do: 'music', song: 'radio_lofi'},
    ],
  },
];
/** The whole story. The places in it are only right for the region this page has loaded; titles and steps always are. */
export const ALL_MISSIONS: Mission[] = [
  ...ISLAND_MISSIONS,
  ...ATHENS_MISSIONS,
  ...THESSALONIKI_MISSIONS,
  ...SERRES_MISSIONS,
  ...XANTHI_MISSIONS,
  ...ISTANBUL_MISSIONS,
  ...MOSCOW_MISSIONS,
  ...TBILISI_MISSIONS,
  ...DUBAI_MISSIONS,
  ...MUMBAI_MISSIONS,
  ...SHANGHAI_MISSIONS,
  ...TOKYO_MISSIONS,
  ...SYDNEY_MISSIONS,
  ...ANTARCTICA_MISSIONS,
  ...RIO_MISSIONS,
  ...SANFRANCISCO_MISSIONS,
  ...NEWYORK_MISSIONS,
  ...LONDON_MISSIONS,
  ...PARIS_MISSIONS,
  ...CAPETOWN_MISSIONS,
  ...NAIROBI_MISSIONS,
  ...CAIRO_MISSIONS,
  ...LIFTOFF_MISSIONS,
  ...HARBOUR_MISSIONS,
  ...FACTORY_MISSIONS,
  ...CAPITAL_MISSIONS,
  ...HOME_MISSIONS,
];
/** The part of it that happens here. */
export const MISSIONS: Mission[] = LIFTOFF
  ? LIFTOFF_MISSIONS
  : PARTY
    ? HOME_MISSIONS
    : CITY
      ? byCity({
          athens: ATHENS_MISSIONS,
          thessaloniki: THESSALONIKI_MISSIONS,
          serres: SERRES_MISSIONS,
          xanthi: XANTHI_MISSIONS,
          istanbul: ISTANBUL_MISSIONS,
          moscow: MOSCOW_MISSIONS,
          tbilisi: TBILISI_MISSIONS,
          dubai: DUBAI_MISSIONS,
          mumbai: MUMBAI_MISSIONS,
          shanghai: SHANGHAI_MISSIONS,
          tokyo: TOKYO_MISSIONS,
          sydney: SYDNEY_MISSIONS,
          antarctica: ANTARCTICA_MISSIONS,
          rio: RIO_MISSIONS,
          sanfrancisco: SANFRANCISCO_MISSIONS,
          newyork: NEWYORK_MISSIONS,
          london: LONDON_MISSIONS,
          paris: PARIS_MISSIONS,
          capetown: CAPETOWN_MISSIONS,
          nairobi: NAIROBI_MISSIONS,
          cairo: CAIRO_MISSIONS,
          harbour: HARBOUR_MISSIONS,
          factory: FACTORY_MISSIONS,
          capital: CAPITAL_MISSIONS,
        })
      : ISLAND_MISSIONS;

/** Where to stand for missions that follow straight on from the one before, by index. */
const AFTER: Record<number, At> = {
  0: [depot.x + 9, depot.z + 29],
  3: [obs.x + 14, obs.z + 40],
  5: [farm.x - 42, farm.z + 52],
  7: [fort.x, fort.z + 34],
  14: [QUAY[0], QUAY[1] - 8],
};
/** Where someone stands who is about to play this region's mission `i`. */
const spot = (i: number): At =>
  MISSIONS[i]?.start?.at ??
  (!CITY
    ? AFTER[i]!
    : byCity<readonly [At, At]>({
        athens: [ARRIVE, HOME],
        thessaloniki: [WHITE_TOWER, SQUARE],
        serres: [STATION, OVEN],
        xanthi: [BAND, CLOCK],
        istanbul: [SQUARE_B, GALATA],
        moscow: [PARK, CLOCK_M],
        tbilisi: [FREEDOM, POST],
        dubai: [CARPARK, CRANE_FOOT],
        mumbai: [QUAYSIDE, COURT],
        shanghai: [PROMENADE, TOWER_FOOT],
        tokyo: [DOG, SHRINE],
        sydney: [WHARF, HYDE_PARK],
        antarctica: [ICE_YARD, RIDGE],
        rio: [RED_BEACH, SAMBA],
        sanfrancisco: [ROTUNDA, TURNTABLE],
        newyork: [LAWN, BENEATH],
        london: [COLUMN, CLOCKTOWER],
        paris: [OBELISK, COLETTE],
        capetown: [PARADE_GROUND, NOON_GUN],
        nairobi: [CITY_SQUARE, CLINIC],
        cairo: [PYRAMIDS_ROAD, ROOFTOP],
        harbour: STARTS.harbour,
        factory: STARTS.factory,
        capital: STARTS.capital,
      })[i === 0 ? 0 : 1]);
/** A game that starts at any mission of the story, with the gear, the money and the rank the couple have by then. Must run on the page of the region it is in. */
export function practice(story: number, hero: HeroId, step = 0): SaveData {
  const i = local(story),
    [x, z] = spot(i),
    n = Math.max(story, FIRST[REGION]),
    weapons = [
      WeaponId.Pistol,
      ...(n >= 4 ? [WeaponId.Rifle] : []),
      ...(n >= 5 ? [WeaponId.Shotgun, WeaponId.Launcher] : []),
      ...(n >= 6 ? [WeaponId.Arc] : []),
    ];
  return {
    v: 2,
    hero,
    mission: n,
    region: REGION,
    x,
    z,
    hour: 9,
    cash: n * 300,
    health: 100,
    armor: n >= 4 ? 60 : 0,
    ammo: {
      pistol: 90,
      rifle: CITY ? 360 : 300,
      shotgun: 48,
      launcher: 24,
      arc: 160,
    },
    weapons,
    grenades: n >= 4 ? 6 : 0,
    upgrades: {},
    visited: MAILBOXES.map(m => m.id),
    stats: {},
    savedAt: 0,
    ...expected(n),
    ...(step ? {at: {step, x, z, yaw: 0, flags: flagsBefore(i, step)}} : {}),
  };
}
/** The game of someone who flies in from another region: the same story and everything they own, in a new place. */
export function landed(gear: SaveData): SaveData {
  const mission = Math.max(gear.mission, FIRST[REGION]),
    [x, z] = spot(local(mission)),
    first =
      ATHENS && !MAILBOXES.some(m => gear.visited.includes(m.id))
        ? ['koukaki']
        : [];
  return {
    ...gear,
    mission,
    region: REGION,
    x,
    z,
    visited: [...gear.visited, ...first],
    at: undefined,
  };
}
/** The parts of a mission that can be started on their own. */
export const phases = (m: Mission) =>
  m.steps.flatMap((s, step) =>
    s.do === 'checkpoint' && s.phase ? [{step, name: s.phase}] : [],
  );
/** What a player who reached `step` has already done. */
export function flagsBefore(i: number, step: number): string[] {
  return MISSIONS[i]!.steps.slice(0, step).flatMap(s =>
    s.do === 'airstrike' && s.stage === AirStage.Shield
      ? [0, 1, 2, 3].map(n => `${s.far ? 'far' : 'gen'}${n}`)
      : s.do === 'sabotage' || s.do === 'destroy'
        ? [...s.ids]
        : s.do === 'take'
          ? [s.flag]
          : s.do === 'scene' && s.id === 'shipfall'
            ? ['shipdown']
            : [],
  );
}
