import {RegionId} from './enums.ts';
import list from '../config/regions.json' with {type: 'json'};
import plans from '../config/warPlans.json' with {type: 'json'};

/** The couple's own firm, Pelekanos Express, only has vans on the island. In every city a local one lends them theirs: its name, what is painted on the side, its colours and its emblem (world/livery.ts). All of them are invented. */
export interface Brand {
  name: string;
  van: string;
  sign: string;
  main: string;
  dark: string;
  emblem: string;
}
/** Where a jet takes off: the middle of the runway, the heading, and half its length and width. The jet waits `jet` metres from the middle, and the hangar stands on the right of it. */
export interface Strip {
  x: number;
  z: number;
  yaw: number;
  half: number;
  width: number;
  jet: number;
}
/** The small motherships inside the walls of a city, clear of the big one. `door` holds the way on, `sealed` cannot be hurt yet. */
export interface SmallShip {
  id: string;
  x: number;
  y: number;
  z: number;
  r: number;
  door?: true;
  sealed?: true;
}
/** Counted from the first mission of the region (`Region.local`). The mission indexes between which the region is at war: in uniform from `army` on, patrolled from `patrols`, free again at `over`. The spires fall in the mission before `spires`, the beam in the one before `beam`. From `gate` on the way to the next region can be opened. */
export interface WarPlan {
  army: number;
  patrols: number;
  spires: number;
  beam: number;
  over: number;
  gate: number;
}
export type Side = 'north' | 'east' | 'south' | 'west';
/** A place on the edge of a city's map: which edge, and how far along it. */
export interface EdgePoint {
  side: Side;
  at: number;
}

/** One entry of config/regions.json. docs/CONFIG.md says what every field means. */
export interface RegionSpec {
  id: RegionId;
  name: string;
  /** The region whose map this one shares. */ map?: RegionId;
  /** On the aliens' world. */ theirs?: true;
  missions: number;
  xp: number[];
  fights: number[];
  war: keyof typeof plans;
  lon: number;
  lat: number;
  brand?: Brand;
  ship: {y: number; wide: number; tall: number; r: number};
  airfield: Strip & {note?: string};
  gates: ({
    to: RegionId;
    ship?: string;
    /** Only opens from the other side. */ inward?: true;
  } & Partial<EdgePoint>)[];
  holders?: EdgePoint[];
  fleet: SmallShip[];
  outposts?: [x: number, z: number][];
  menuHour?: number;
  arrival?: {from: [number, number]; toward: [number, number]};
  departure: string;
  radio?: {during: string[]; after?: string[]; from?: 'beam' | 'over'};
  text: {
    loading: string;
    tip?: string;
    safer: string;
    shut: string;
    open?: string;
  };
}

/** A place of the story, with everything about it that is a setting. The settings are in config/regions.json, in the order of the story. */
export class Region {
  static readonly all: readonly Region[] = (() => {
    let first = 0;
    return (list as unknown as RegionSpec[]).map((spec, index) => {
      const r = new Region(spec, index, first);
      first += spec.missions;
      return r;
    });
  })();
  /** How many missions the whole story has. */
  static readonly story = Region.all.reduce((n, r) => n + r.spec.missions, 0);
  static of(id: RegionId): Region {
    return Region.all.find(r => r.id === id)!;
  }
  /** Where the story is at mission `story`. */
  static at(story: number): Region {
    return Region.all.findLast(r => r.first <= story) ?? Region.all[0]!;
  }
  /** The couple come back to some places: the last visit that `may` be made. */
  static visit(id: RegionId, may: (r: Region) => boolean): Region {
    const place = Region.of(id).place;
    return (
      Region.all.findLast(r => r.place === place && may(r)) ?? Region.of(id)
    );
  }
  /** The place on the ground, whichever visit this is. */
  get place(): RegionId {
    return this.spec.map ?? this.id;
  }
  /** What the place is called, whichever visit this is. */
  get town(): string {
    return Region.of(this.place).name;
  }
  /** The region with this name, if there is one: for whatever comes from outside, such as an address or a saved game. */
  static parse(name: unknown): Region | undefined {
    return Region.all.find(r => r.id === name);
  }

  readonly spec: RegionSpec;
  readonly index: number;
  /** Its first mission, counted through the whole story. */ readonly first: number;
  readonly war: WarPlan;
  private constructor(spec: RegionSpec, index: number, first: number) {
    this.spec = spec;
    this.index = index;
    this.first = first;
    this.war = plans[spec.war];
  }
  get id(): RegionId {
    return this.spec.id;
  }
  get name(): string {
    return this.spec.name;
  }
  /** The mission after its last one. */
  get end(): number {
    return this.first + this.spec.missions;
  }
  get previous(): Region | undefined {
    return Region.all[this.index - 1];
  }
  get next(): Region | undefined {
    return Region.all[this.index + 1];
  }
  /** A real city, built from map data instead of invented. */
  get city(): boolean {
    return this.id !== RegionId.Island;
  }
  /** Nobody is at war here any more, or not yet again. */
  get quiet(): boolean {
    return this.spec.war === 'quiet';
  }
  /** The small mothership that holds the way on. */
  get door(): SmallShip | undefined {
    return this.spec.fleet.find(s => s.door);
  }
  /** How far the story of this region is: 0 before its first mission, and the number of its missions once it is over. */
  local(story: number): number {
    return Math.min(Math.max(story - this.first, 0), this.spec.missions);
  }
}
