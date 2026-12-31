/** Career totals shown under the player's name on `/profile`. */
export type ProfileStats = { games: number; darts: number; minutes: number };

/** Alpine scope of `profileSnapshot()`. */
export type ProfileSnapshotContext = {
  /** Holds until the career totals settle, success or failure. */
  loading: boolean;
  statsLine: string;
  initials: (name: string) => string;
  init(): Promise<void>;
};
