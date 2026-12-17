/** Entries kept per Worker isolate; the oldest goes first past this. */
const MAX_ENTRIES = 100;

const playerIds = new Map<string, string>();

/** The player id remembered for `authUserId` in this isolate, if any. */
export function getCachedPlayerId(authUserId: string): string | undefined {
  return playerIds.get(authUserId);
}

/** Remembers a provisioned player's id; only successful lookups belong here. */
export function rememberPlayerId(authUserId: string, playerId: string): void {
  playerIds.delete(authUserId);
  playerIds.set(authUserId, playerId);
  if (playerIds.size > MAX_ENTRIES) {
    const oldest = playerIds.keys().next().value;
    if (oldest !== undefined) playerIds.delete(oldest);
  }
}

/** Forgets every remembered id. */
export function clearPlayerIdCache(): void {
  playerIds.clear();
}
