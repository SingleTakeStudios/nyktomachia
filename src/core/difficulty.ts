export type DifficultyId = 'story' | 'normal' | 'hard' | 'titan';
export interface Difficulty {
  name: string; text: string; damageTaken: number; alienHealth: number; alienCadence: number;
  /** Multiplies how many foot soldiers each wave brings. */ numbers: number;
  /** Strength of the partner and of allied soldiers. */ allies: number;
  /** Chance of supplies from fallen aliens. */ drops: number;
  /** Whether each retry of a mission quietly gets easier. */ mercy: boolean;
}
export const DIFFICULTY: Record<DifficultyId, Difficulty> = {
  story: { name: 'Story', text: 'For the view and the jokes. Aliens hit softly and miss often.', damageTaken: 0.45, alienHealth: 0.75, alienCadence: 1.35, numbers: 0.8, allies: 1.5, drops: 1.5, mercy: true },
  normal: { name: 'Normal', text: 'A fair fight. Retrying a mission makes it a little easier.', damageTaken: 0.8, alienHealth: 1, alienCadence: 1, numbers: 1, allies: 1, drops: 1, mercy: true },
  hard: { name: 'Hard', text: 'Bigger waves, faster guns, fewer supplies.', damageTaken: 1.25, alienHealth: 1.3, alienCadence: 0.8, numbers: 1.35, allies: 0.8, drops: 0.75, mercy: true },
  titan: { name: 'Titanomachy', text: 'War with the gods. Huge waves, few supplies, and retries never get easier.', damageTaken: 1.7, alienHealth: 1.6, alienCadence: 0.65, numbers: 1.7, allies: 0.6, drops: 0.5, mercy: false },
};
export const DIFFICULTY_IDS = Object.keys(DIFFICULTY) as DifficultyId[];
