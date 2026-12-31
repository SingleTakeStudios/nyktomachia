import {HeroId, RegionId} from './core/enums.ts';
import app from './config/app.json' with {type: 'json'};
import heroes from './config/heroes.json' with {type: 'json'};
import {Region, type Brand, type WarPlan} from './core/region.ts';

/** Team name shown on the opening logo screen, the About page and the page title. */
export const STUDIO = app.studio;
export const GAME_TITLE = app.title;
declare const __GAME_VERSION__: string | undefined; // filled in by vite.config.ts; missing in the unit tests
export const VERSION =
  typeof __GAME_VERSION__ === 'string' ? __GAME_VERSION__ : 'test';

export const REGIONS: readonly RegionId[] = Region.all.map(r => r.id);
const known = (v: unknown): RegionId | undefined => Region.parse(v)?.id;
const REGION_KEY = 'nyktomachia.region';
/** The story is one list of missions that runs through every region. This is where each region's part of it begins. */
export const FIRST = Object.fromEntries(
  Region.all.map(r => [r.id, r.first]),
) as Record<RegionId, number>;
export const STORY = Region.story;
/** Where the story is at mission `story`. */
export const regionOf = (story: number): RegionId => Region.at(story).id;
/** Which map this page has loaded. The page reloads to change it, so everything built from it at start-up can stay constant. A worker is told through its name. */
export const REGION: RegionId = (() => {
  const g = globalThis as {
    document?: unknown;
    name?: string;
    location?: {search?: string};
  };
  if (!g.document) return known(g.name) ?? RegionId.Island;
  const asked = known(
    new URLSearchParams(g.location?.search ?? '').get('region'),
  );
  if (asked) return asked;
  try {
    return (
      known(sessionStorage.getItem(REGION_KEY)) ??
      known(
        (
          JSON.parse(localStorage.getItem('nyktomachia.save') ?? '{}') as {
            region?: string;
          } | null
        )?.region,
      ) ??
      RegionId.Island
    );
  } catch {
    return RegionId.Island;
  }
})();
const here = Region.of(REGION);
/** The settings of that place. */
export const SPEC = here.spec;
/** The couple come back to Athens twice: to leave for space (`athens2`), and when it is all over (`home`). It is the same map. */
export const LIFTOFF = REGION === RegionId.AthensAgain,
  PARTY = REGION === RegionId.Home,
  HARBOUR = REGION === RegionId.Harbour,
  FACTORY = REGION === RegionId.Factory,
  CAPITAL = REGION === RegionId.Capital;
/** Where the aliens come from. No people, no cars, another sky. */
export const THEIRS = SPEC.theirs === true;
export const ATHENS = REGION === RegionId.Athens || LIFTOFF || PARTY,
  THESSALONIKI = REGION === RegionId.Thessaloniki,
  SERRES = REGION === RegionId.Serres,
  XANTHI = REGION === RegionId.Xanthi,
  ISTANBUL = REGION === RegionId.Istanbul,
  MOSCOW = REGION === RegionId.Moscow,
  TBILISI = REGION === RegionId.Tbilisi,
  DUBAI = REGION === RegionId.Dubai,
  MUMBAI = REGION === RegionId.Mumbai,
  SHANGHAI = REGION === RegionId.Shanghai,
  TOKYO = REGION === RegionId.Tokyo,
  SYDNEY = REGION === RegionId.Sydney,
  ANTARCTICA = REGION === RegionId.Antarctica,
  RIO = REGION === RegionId.Rio,
  SANFRANCISCO = REGION === RegionId.SanFrancisco,
  NEWYORK = REGION === RegionId.NewYork,
  LONDON = REGION === RegionId.London,
  PARIS = REGION === RegionId.Paris,
  CAPETOWN = REGION === RegionId.CapeTown,
  NAIROBI = REGION === RegionId.Nairobi,
  CAIRO = REGION === RegionId.Cairo;
/** Where it can snow. */
export const SNOWY = SERRES || MOSCOW || ANTARCTICA;
/** Something that differs from city to city. The island is not in it. */
export type MapId = Exclude<RegionId, 'island' | 'athens2' | 'home'>;
/** The map of this region: the last visits to Athens share the first one's. */
export const MAP = (
  REGION === RegionId.Island ? RegionId.Thessaloniki : (SPEC.map ?? REGION)
) as MapId;
export const byCity = <T>(o: Record<MapId, T>): T => o[MAP];
/** A real city, built from map data instead of invented. */
export const CITY = here.city;
/** The courier firm of each city. */
export const BRANDS = Object.fromEntries(
  Region.all.flatMap(r => (r.spec.brand ? [[r.id, r.spec.brand]] : [])),
) as Record<
  Exclude<MapId, RegionId.Harbour | RegionId.Factory | RegionId.Capital>,
  Brand
>;
export const BRAND: Brand | null =
  CITY && !THEIRS ? Region.of(MAP).spec.brand! : null; // on the aliens' world they drive their own old van again
/** How far the story of this region is: 0 before its first mission, and the number of its missions once it is over. */
export const local = (story: number, r: RegionId = REGION) =>
  Region.of(r).local(story);
/** Loads the other map, by reloading the page. */
export function travelTo(to: RegionId) {
  try {
    sessionStorage.setItem(REGION_KEY, to);
  } catch {
    /* then the address has to say it */
  }
  const u = new URL(location.href);
  if (u.searchParams.has('region') || REGION === to)
    u.searchParams.set('region', to);
  if (u.href === location.href) location.reload();
  else location.href = u.href;
}

/** Metres. The island is a 10.24 km square; the cities are half as wide, drawn twice as finely. */
export const WORLD_SIZE = CITY ? 5120 : 10240;
export const HALF_WORLD = WORLD_SIZE / 2;
export const SEA_LEVEL = 0;
export const WORLD_SEED = 20261127;

/** Nobody is at war here any more, or not yet again. */
export const QUIET = here.quiet;
/** Between which missions this region is at war (config/warPlans.json). */
export const WAR: WarPlan = here.war;
export const inUniform = (mission: number) => mission >= WAR.army;
export const atWar = (mission: number) =>
  mission >= WAR.army && mission < WAR.over;

/** `army` is the uniform they wear after training. */
export const HEROES = heroes as Record<
  HeroId,
  {name: string; sex: 'f' | 'm'; model: string; army: string; blurb: string}
>;
export const otherHero = (h: HeroId): HeroId =>
  h === HeroId.Danae ? HeroId.Nikos : HeroId.Danae;
