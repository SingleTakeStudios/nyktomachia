import {
  DifficultyId,
  HeroId,
  Language,
  QualityLevel,
  RegionId,
} from './enums.ts';
import {Region} from './region.ts';
import {expected} from './ranks.ts';

/** Ways to make it easier than it is meant to be. All of them are off until the player wants them. */
export const CHEATS = {
  /** Nothing hurts the couple, or what they drive or fly. */
  cheatHealth: false,
  /** Guns, grenades, rockets and the laser never run out. */
  cheatAmmo: false,
  /** The jet's afterburner and hyper speed never run dry. */
  cheatBoost: false,
  /** Nothing hurts a car, its riders or the parcel while nitro burns. */
  cheatNitro: false,
  /** Both run twice as fast. */
  cheatSpeed: false,
  /** Ten times the damage. */
  cheatDamage: false,
  /** Overdrive whenever they like. */
  cheatBond: false,
};
export type Cheats = typeof CHEATS;

export interface Settings extends Cheats {
  master: number;
  music: number;
  voice: number;
  sfx: number;
  sens: number;
  invertY: boolean;
  quality: QualityLevel;
  subtitles: boolean;
  difficulty: DifficultyId;
  language: Language;
}
export const DEFAULT_SETTINGS: Settings = {
  ...CHEATS,
  master: 0.8,
  music: 0.55,
  voice: 1,
  sfx: 0.8,
  sens: 1,
  invertY: false,
  quality: QualityLevel.Medium,
  subtitles: true,
  difficulty: DifficultyId.Normal,
  language: (globalThis.navigator?.language ?? '').startsWith(Language.Greek)
    ? Language.Greek
    : Language.English,
};

export interface SaveData {
  v: 2;
  hero: HeroId;
  /** Counted through the whole story, not per region. */ mission: number;
  /** Where they are. Missing in old saves from the island. */ region?: RegionId;
  x: number;
  z: number;
  hour: number;
  cash: number;
  health: number;
  armor: number;
  ammo: Record<string, number>;
  weapons: string[];
  grenades: number;
  upgrades: Record<string, number>;
  visited: string[];
  stats: Record<string, number>;
  savedAt: number;
  /** Missing in saves from before ranks. */ xp?: number;
  /** XP in the army of the world. Missing in saves from before there were two armies. */ un?: number;
  /** Part of the way through a long mission: the checkpoint to go back to. */
  at?: {step: number; x: number; z: number; yaw: number; flags: string[]};
}
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** The saved game and the settings, kept in the browser. */
export class SaveStore {
  private static readonly SAVE = 'nyktomachia.save';
  private static readonly SETTINGS = 'nyktomachia.settings';
  /** What the game was called before, newest first. */
  private static readonly FORMER = ['the-last-signal', 'last-delivery'];
  /** Null where the browser keeps nothing: then a game lasts as long as the page. */
  private readonly store: Store | null;

  constructor(store: Store | null) {
    this.store = store;
    if (!store) return;
    try {
      this.migrate(store);
      this.join(store);
    } catch {
      /* storage is full or blocked: the old copies stay where they are */
    }
  }
  /** The storage of this browser, if it lets us have it. */
  static browser(): SaveStore {
    let store: Store | null = null;
    try {
      store = globalThis.localStorage ?? null;
    } catch {
      /* blocked */
    }
    return new SaveStore(store);
  }

  load(): SaveData | null {
    return SaveStore.parse(this.store?.getItem(SaveStore.SAVE) ?? null);
  }
  write(d: SaveData): boolean {
    try {
      this.store?.setItem(SaveStore.SAVE, JSON.stringify(d));
      return true;
    } catch {
      return false;
    }
  }
  loadSettings(): Settings {
    try {
      return {
        ...DEFAULT_SETTINGS,
        ...(JSON.parse(
          this.store?.getItem(SaveStore.SETTINGS) ?? '{}',
        ) as Partial<Settings>),
      };
    } catch {
      return {...DEFAULT_SETTINGS};
    }
  }
  writeSettings(s: Settings): void {
    try {
      this.store?.setItem(SaveStore.SETTINGS, JSON.stringify(s));
    } catch {
      /* private mode: settings last for the session */
    }
  }

  /** A save from text, or null if it is damaged or not one of ours. */
  static parse(raw: string | null): SaveData | null {
    if (!raw) return null;
    try {
      const d = JSON.parse(raw) as SaveData;
      const ok =
        d.v === 2 &&
        Object.values(HeroId).includes(d.hero) &&
        [d.mission, d.x, d.z, d.hour, d.cash, d.health].every(
          Number.isFinite,
        ) &&
        Array.isArray(d.weapons) &&
        Array.isArray(d.visited);
      return ok ? d : null;
    } catch {
      return null;
    }
  }
  /** Moves a save and settings made under the game's earlier titles to the current keys, once. */
  private migrate(s: Store): void {
    for (const name of SaveStore.FORMER)
      for (const [from, to] of [
        [`${name}.save`, SaveStore.SAVE],
        [`${name}.settings`, SaveStore.SETTINGS],
      ] as const) {
        const old = s.getItem(from);
        if (old === null) continue;
        if (s.getItem(to) === null) s.setItem(to, old);
        s.removeItem(from);
      }
  }
  /** Every region used to have its own save and count its own missions. Joins them into one story: whoever got as far as a city has done everything before it. */
  private join(s: Store): void {
    const old = Region.all
      .slice(1)
      .map(r => ({r, key: `${SaveStore.SAVE}.${r.id}`}));
    if (old.every(o => s.getItem(o.key) === null)) return;
    const main = SaveStore.parse(s.getItem(SaveStore.SAVE)),
      all: SaveData[] = main
        ? [{...main, region: main.region ?? RegionId.Island}]
        : [];
    for (const {r, key} of old) {
      const d = SaveStore.parse(s.getItem(key));
      if (d) all.push({...d, region: r.id, mission: r.first + d.mission});
    }
    const last = all.reduce<SaveData | null>(
      (a, b) => (a && a.mission > b.mission ? a : b),
      null,
    );
    const best = (f: (d: SaveData) => Record<string, number>) => {
      const o: Record<string, number> = {};
      for (const d of all)
        for (const [k, n] of Object.entries(f(d)))
          o[k] = Math.max(o[k] ?? 0, n);
      return o;
    };
    if (last)
      s.setItem(
        SaveStore.SAVE,
        JSON.stringify({
          ...last,
          cash: Math.max(...all.map(d => d.cash)),
          xp: Math.max(expected(last.mission).xp, ...all.map(d => d.xp ?? 0)),
          upgrades: best(d => d.upgrades),
          stats: best(d => d.stats),
          ammo: best(d => d.ammo),
          weapons: [...new Set(all.flatMap(d => d.weapons))],
          visited: [...new Set(all.flatMap(d => d.visited))],
        } satisfies SaveData),
      );
    for (const o of old) s.removeItem(o.key);
  }
}
export const saves = SaveStore.browser();
