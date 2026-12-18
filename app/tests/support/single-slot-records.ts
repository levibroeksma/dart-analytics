/**
 * The `game` store's record lookup for a test stub that models one slot: the
 * stub's own `sessionId`/`gameTypeKey` are its only record. Spread into a
 * stub so reconciliation reads the stub's current fields.
 */
type Slot = {
  sessionId: string | null;
  gameTypeKey?: string | null;
  reset(): void;
};

export function singleSlotRecords() {
  return {
    recordFor(this: Slot, gameTypeKey: string) {
      return this.sessionId && this.gameTypeKey === gameTypeKey
        ? { sessionId: this.sessionId }
        : null;
    },
    select(this: Slot, sessionId: string) {
      return this.sessionId === sessionId;
    },
    drop(this: Slot, sessionId: string) {
      if (this.sessionId === sessionId) this.reset();
    },
  };
}
