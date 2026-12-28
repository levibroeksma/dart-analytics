import { fetchSessionReplay } from "@client/api/statistics";
import { ReplaySessionIdParam } from "@client/api/types";
import { readReplayPage } from "@client/stats-cache/cache";
import { foldReplay } from "@lib/stats/replay-fold";
import { loadErrorOf } from "@lib/stats/replay-load-error";
import { replayReadouts } from "@lib/stats/replay-readouts";
import { replayTurnReadouts } from "@lib/stats/replay-turn-readouts";
import type { ReplayPageSchemaData } from "@client/api/types";
import type {
  LoadedReplayHeader,
  LoadedReplayTurn,
  ReplayBoardView,
  ReplayFold,
  ReplayLoadError,
  ReplayReadouts,
} from "@lib/types";

/**
 * Session replay state (`10-Statistics/02-Replay.md`, D371 decision 8,
 * D414): the header and every loaded turn of the session a replay card
 * opened, read page by page through the `replayPages` cache and folded from
 * page 1 on every load. Registered through
 * `Alpine.store("replay", replayStore())`. The loaded header and turns are
 * also held raw in the closure, so the fold never walks Alpine's reactive
 * proxies. Each `open()` starts a new generation; a page from an earlier
 * one is dropped.
 */
export function replayStore() {
  let queue: Promise<void> = Promise.resolve();
  let generation = 0;
  let loadedHeader: LoadedReplayHeader | null = null;
  let loadedTurns: LoadedReplayTurn[] = [];

  const state = {
    sessionId: null as string | null,
    header: null as LoadedReplayHeader | null,
    turns: [] as LoadedReplayTurn[],
    nextCursor: null as string | null,
    fold: null as ReplayFold | null,
    loading: false,
    error: null as ReplayLoadError | null,
    selectedIndex: null as number | null,
    boardView: "TURNS" as ReplayBoardView,

    /**
     * Clears the previous session and loads `sessionId`'s first page. An id
     * the replay route's own `ReplaySessionIdParam` would reject is
     * `NOT_FOUND`, and nothing is fetched: a malformed id never reaches a
     * request path.
     */
    async open(sessionId: string) {
      generation += 1;
      queue = Promise.resolve();
      loadedHeader = null;
      loadedTurns = [];
      Object.assign(this, {
        sessionId: null,
        header: null,
        turns: [],
        nextCursor: null,
        fold: null,
        loading: false,
        error: null,
        selectedIndex: null,
        boardView: "TURNS",
      });
      if (!ReplaySessionIdParam.safeParse(sessionId).success) {
        this.error = "NOT_FOUND";
        return;
      }
      this.sessionId = sessionId;
      await this.loadNext();
    },

    /** Queues the next page behind any load still running, so each cursor is read once and pages append in order. */
    loadNext(): Promise<void> {
      const mine = generation;
      const next = queue.then(() => this.loadPage(mine));
      queue = next;
      return next;
    },

    /** Reads the page after the loaded ones (the first when none is); a no-op once `nextCursor` is `null` or a newer `open()` has started. Never rejects. */
    async loadPage(mine: number): Promise<void> {
      const sessionId = this.sessionId;
      if (sessionId === null || mine !== generation) return;
      const cursor = loadedHeader === null ? undefined : this.nextCursor;
      if (cursor === null) return;
      this.loading = true;
      this.error = null;
      try {
        const page = await readReplayPage<ReplayPageSchemaData>(
          sessionId,
          cursor,
          () => fetchSessionReplay(sessionId, { cursor }),
        );
        if (mine === generation) this.append(page);
      } catch (cause) {
        if (mine === generation) this.error = loadErrorOf(cause);
      } finally {
        if (mine === generation) this.loading = false;
      }
    },

    /**
     * Appends `page`'s turns and refolds every loaded turn from page 1.
     * @throws when the first page carries no header.
     */
    append(page: ReplayPageSchemaData) {
      const header = loadedHeader ?? page.header;
      if (header === null) {
        throw new Error("The first replay page carries no header.");
      }
      loadedHeader = header;
      loadedTurns = [...loadedTurns, ...page.turns];
      this.header = header;
      this.turns = loadedTurns;
      this.nextCursor = page.nextCursor;
      this.fold = foldReplay(header, loadedTurns);
      if (this.selectedIndex === null && loadedTurns.length > 0) {
        this.selectedIndex = 0;
      }
    },

    /** Picks the turn whose darts the board marks. */
    select(index: number) {
      this.selectedIndex = index;
    },

    /** Selects the turn before the selected one; stays on the first. */
    selectPrevious() {
      if (this.selectedIndex === null) return;
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
    },

    /** Selects the turn after the selected one; stays on the last loaded turn. */
    selectNext() {
      if (this.selectedIndex === null) return;
      this.selectedIndex = Math.min(
        this.turns.length - 1,
        this.selectedIndex + 1,
      );
    },

    /** Switches the board between the selected turn's darts and the session heatmap. */
    showBoard(view: ReplayBoardView) {
      this.boardView = view;
    },
  };
  return Object.defineProperties(state, {
    ...Object.getOwnPropertyDescriptors(replayReadouts),
    ...Object.getOwnPropertyDescriptors(replayTurnReadouts),
  }) as typeof state & ReplayReadouts;
}
