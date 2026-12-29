/** What a ship took from its city, and what that does to the world there: the lying compass of Sydney, the tide of Mumbai and so on. `Game` makes the one that belongs to the region and none of them knows about the others. */
export interface CityEffect {
  update(dt: number): void;
  /** Puts it where the story says it should be, at once: at the start of a game, or after a retry. */
  settle?(): void;
}
