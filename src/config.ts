/** Team name shown on the opening logo screen, the About page and the page title. */
export const STUDIO = 'Single Take Studios';
export const GAME_TITLE = 'NYKTOMACHIA';
declare const __GAME_VERSION__: string | undefined; // filled in by vite.config.ts; missing in the unit tests
export const VERSION = typeof __GAME_VERSION__ === 'string' ? __GAME_VERSION__ : 'test';

export const REGIONS = ['island', 'athens', 'thessaloniki'] as const;
export type RegionId = (typeof REGIONS)[number];
const known = (v: unknown): RegionId | undefined => REGIONS.find(r => r === v);
const REGION_KEY = 'nyktomachia.region';
/** The story is one list of missions that runs through every region. This is where each region's part of it begins. */
export const FIRST: Record<RegionId, number> = { island: 0, athens: 14, thessaloniki: 20 };
export const STORY = 26;
/** Where the story is at mission `story`. */
export const regionOf = (story: number): RegionId => REGIONS.findLast(r => FIRST[r] <= story) ?? 'island';
/** Which map this page has loaded. The page reloads to change it, so everything built from it at start-up can stay constant. A worker is told through its name. */
export const REGION: RegionId = (() => {
  const g = globalThis as { document?: unknown; name?: string; location?: { search?: string } }; if (!g.document) return known(g.name) ?? 'island';
  const asked = known(new URLSearchParams(g.location?.search ?? '').get('region')); if (asked) return asked;
  try { return known(sessionStorage.getItem(REGION_KEY)) ?? known((JSON.parse(localStorage.getItem('nyktomachia.save') ?? '{}') as { region?: string } | null)?.region) ?? 'island'; } catch { return 'island'; }
})();
export const ATHENS = REGION === 'athens', THESSALONIKI = REGION === 'thessaloniki';
/** A real city, built from map data instead of invented. */
export const CITY = REGION !== 'island';
/** How far the story of this region is: 0 before its first mission, and the number of its missions once it is over. */
export const local = (story: number, r: RegionId = REGION) => Math.min(Math.max(story - FIRST[r], 0), (FIRST[REGIONS[REGIONS.indexOf(r) + 1]!] ?? STORY) - FIRST[r]);
/** Loads the other map, by reloading the page. */
export function travelTo(to: RegionId) {
  try { sessionStorage.setItem(REGION_KEY, to); } catch { /* then the address has to say it */ }
  const u = new URL(location.href); if (u.searchParams.has('region') || REGION === to) u.searchParams.set('region', to); if (u.href === location.href) location.reload(); else location.href = u.href;
}

/** Metres. The island is a 10.24 km square; the cities are half as wide, drawn twice as finely. */
export const WORLD_SIZE = CITY ? 5120 : 10240;
export const HALF_WORLD = WORLD_SIZE / 2;
export const SEA_LEVEL = 0;
export const WORLD_SEED = 20261127;

/** Counted from the first mission of the region (`local`). The mission indexes between which the region is at war: in uniform from `army` on, patrolled from `patrols`, free again at `over`. The spires fall in the mission before `spires`, the beam in the one before `beam`. From `gate` on the way to the next region can be opened. */
export const WAR = CITY ? { army: 0, patrols: 0, spires: 2, beam: 5, over: 6, gate: 6 } /* both cities follow the same plan */ : { army: 4, patrols: 5, spires: 6, beam: 8, over: 9, gate: 14 };
export const inUniform = (mission: number) => mission >= WAR.army;
export const atWar = (mission: number) => mission >= WAR.army && mission < WAR.over;

export type HeroId = 'danae' | 'nikos';
/** `army` is the uniform they wear after training. */
export const HEROES: Record<HeroId, { name: string; sex: 'f' | 'm'; model: string; army: string; blurb: string }> = {
  danae: { name: 'Danae', sex: 'f', model: 'hero_f', army: 'hero_army_f', blurb: 'Drives fast, aims faster. Never reads the delivery notes.' },
  nikos: { name: 'Nikos', sex: 'm', model: 'hero_m', army: 'hero_army_m', blurb: 'Knows every shortcut. Denies the wheel incident.' },
};
export const otherHero = (h: HeroId): HeroId => (h === 'danae' ? 'nikos' : 'danae');
