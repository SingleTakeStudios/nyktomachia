import {DifficultyId} from './enums.ts';
import levels from '../config/difficulty.json' with {type: 'json'};
export interface Difficulty {
  name: string;
  text: string;
  damageTaken: number;
  alienHealth: number;
  alienCadence: number;
  /** Multiplies how many foot soldiers each wave brings. */
  numbers: number;
  /** Strength of the partner and of allied soldiers. */
  allies: number;
  /** Chance of supplies from fallen aliens. */
  drops: number;
  /** Whether each retry of a mission quietly gets easier. */
  mercy: boolean;
}
export const DIFFICULTY = levels as Record<DifficultyId, Difficulty>;
export const DIFFICULTY_IDS = Object.keys(DIFFICULTY) as DifficultyId[];
