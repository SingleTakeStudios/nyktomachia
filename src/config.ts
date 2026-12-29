/** Team name shown on the opening logo screen, the About page and the page title. */
export const STUDIO = 'Single Take Studios';
export const GAME_TITLE = 'NYKTOMACHIA';
declare const __GAME_VERSION__: string | undefined; // filled in by vite.config.ts; missing in the unit tests
export const VERSION = typeof __GAME_VERSION__ === 'string' ? __GAME_VERSION__ : 'test';

export const WORLD_SIZE = 10240; // metres: a 10.24 x 10.24 km map
export const HALF_WORLD = WORLD_SIZE / 2;
export const SEA_LEVEL = 0;
export const WORLD_SEED = 20261127;

/** The mission indexes between which the island is at war: in uniform from `army` on, patrolled from `patrols`, free again at `over`. */
export const WAR = { army: 4, patrols: 5, over: 9 };
export const inUniform = (mission: number) => mission >= WAR.army;
export const atWar = (mission: number) => mission >= WAR.army && mission < WAR.over;

export type HeroId = 'danae' | 'nikos';
/** `army` is the uniform they wear after training. */
export const HEROES: Record<HeroId, { name: string; sex: 'f' | 'm'; model: string; army: string; blurb: string }> = {
  danae: { name: 'Danae', sex: 'f', model: 'hero_f', army: 'hero_army_f', blurb: 'Drives fast, aims faster. Never reads the delivery notes.' },
  nikos: { name: 'Nikos', sex: 'm', model: 'hero_m', army: 'hero_army_m', blurb: 'Knows every shortcut. Denies the wheel incident.' },
};
export const otherHero = (h: HeroId): HeroId => (h === 'danae' ? 'nikos' : 'danae');
