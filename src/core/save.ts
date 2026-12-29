import { REGION, type HeroId, type RegionId } from '../config.ts';
import type { Language } from '../i18n/i18n.ts';
import type { DifficultyId } from './difficulty.ts';

export interface Settings { master: number; music: number; voice: number; sfx: number; sens: number; invertY: boolean; quality: 'low' | 'medium' | 'high'; subtitles: boolean; difficulty: DifficultyId; language: Language }
export const DEFAULT_SETTINGS: Settings = { master: 0.8, music: 0.55, voice: 1, sfx: 0.8, sens: 1, invertY: false, quality: 'medium', subtitles: true, difficulty: 'normal', language: (globalThis.navigator?.language ?? '').startsWith('el') ? 'el' : 'en' };

export interface SaveData {
  v: 2; hero: HeroId; mission: number; x: number; z: number; hour: number; cash: number; health: number; armor: number;
  ammo: Record<string, number>; weapons: string[]; grenades: number; upgrades: Record<string, number>; visited: string[]; stats: Record<string, number>; savedAt: number; /** Missing in saves from before ranks. */ xp?: number;
  /** Part of the way through a long mission: the checkpoint to go back to. */ at?: { step: number; x: number; z: number; yaw: number; flags: string[] };
}
const SAVE = 'nyktomachia.save', SETTINGS = 'nyktomachia.settings';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const store = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };

/** Moves a save and settings made under the game's earlier titles, newest first, to the current keys, once. */
function migrate() {
  const s = store(); if (!s) return;
  try { for (const [from, to] of ['the-last-signal', 'last-delivery'].flatMap(n => [[`${n}.save`, SAVE], [`${n}.settings`, SETTINGS]] as const)) { const old = s.getItem(from); if (old === null) continue; if (s.getItem(to) === null) s.setItem(to, old); s.removeItem(from); } } catch { /* storage is full or blocked: the old copy stays where it is */ }
}
migrate();

export function parseSave(raw: string | null): SaveData | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as SaveData;
    const ok = d.v === 2 && (d.hero === 'danae' || d.hero === 'nikos') && [d.mission, d.x, d.z, d.hour, d.cash, d.health].every(Number.isFinite) && Array.isArray(d.weapons) && Array.isArray(d.visited);
    return ok ? d : null;
  } catch { return null; }
}
/** Every episode has its own saved game. */
const slot = (r: RegionId) => (r === 'island' ? SAVE : `${SAVE}.${r}`);
export const loadSave = (r: RegionId = REGION) => parseSave(store()?.getItem(slot(r)) ?? null);
export function writeSave(d: SaveData): boolean { try { store()?.setItem(slot(REGION), JSON.stringify(d)); return true; } catch { return false; } }
export function loadSettings(): Settings {
  try { return { ...DEFAULT_SETTINGS, ...(JSON.parse(store()?.getItem(SETTINGS) ?? '{}') as Partial<Settings>) }; } catch { return { ...DEFAULT_SETTINGS }; }
}
export function writeSettings(s: Settings) { try { store()?.setItem(SETTINGS, JSON.stringify(s)); } catch { /* private mode: settings last for the session */ } }
