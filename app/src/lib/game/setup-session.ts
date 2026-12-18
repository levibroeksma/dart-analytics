import {
  fetchActiveSessions,
  completeSession,
  type SessionActiveData,
} from "@client/api/sessions";
import { reconcileActiveSession } from "@lib/game/session-recovery";
import { isEmptyHere } from "@lib/game/empty-sessions";
import { DEFAULT_BOT_LEVEL } from "@lib/game/rulesets/capabilities";
import type { SetupSessionContext, StarterStepOptions } from "./types";

/** The who-throws-first step: open it, resolve it, cancel it. */
const STARTER_METHODS = {
  beginStart(this: SetupSessionContext) {
    if (this.guests.length === 0 && !this.bot) return this.start();
    this.starterOpen = true;
  },

  resolveStarter(this: SetupSessionContext, starterIndex: 0 | 1) {
    this.starterIndex = starterIndex;
    this.starterOpen = false;
    return this.start();
  },

  cancelStarter(this: SetupSessionContext) {
    this.starterOpen = false;
  },

  starterOptions(this: SetupSessionContext): StarterStepOptions {
    return {
      sides: () => [
        this.$store.profile?.displayName || "You",
        this.bot ? "Dartbot" : (this.guests[0]?.displayName ?? ""),
      ],
      opponentIsBot: () => this.bot !== null,
      onResolve: (starterIndex) => void this.resolveStarter(starterIndex),
      onCancel: () => this.cancelStarter(),
    };
  },
};

/**
 * Abandons this game's open session when no dart of it was thrown on this
 * device, so starting a new game replaces it without asking. Resolves false
 * when the session has turns here or the abandon fails; the modal then asks.
 */
async function replacedEmpty(
  context: SetupSessionContext,
  session: SessionActiveData | null,
): Promise<boolean> {
  const game = context.$store.game;
  if (!session || !isEmptyHere(session, game.records ?? {})) return false;
  try {
    await completeSession(session.sessionId, "ABANDONED");
  } catch {
    return false;
  }
  game.drop(session.sessionId);
  return true;
}

/** The active-session modal for one game: reconcile against the server's list, retry, continue to play. */
function activeSessionMethods(gameTypeKey: string, playHref: string) {
  return {
    async reconcile(
      this: SetupSessionContext,
      activeSessions: SessionActiveData[],
    ) {
      const result = await reconcileActiveSession(
        gameTypeKey,
        activeSessions,
        this.$store.game,
      );

      if (
        result.action === "no_active" ||
        (result.action === "match" &&
          (await replacedEmpty(this, result.activeSession)))
      ) {
        this.showActiveSessionModal = false;
      } else {
        this.activeSession = result.activeSession;
        this.activeSessionLocal = result.action === "match";
        this.showActiveSessionModal = true;
      }
    },

    async retryReconciliation(this: SetupSessionContext) {
      this.loadingReconciliation = true;
      try {
        const activeSessions = await fetchActiveSessions();
        await this.reconcile(activeSessions);
      } finally {
        this.loadingReconciliation = false;
      }
    },

    continueSession(this: SetupSessionContext) {
      this.showActiveSessionModal = false;
      globalThis.location.href = playHref;
    },
  };
}

/** Leaving setup, abandoning the active session, and unseating the opponent. */
const LEAVE_METHODS = {
  leaveSetup(this: SetupSessionContext) {
    globalThis.location.href = "/games";
  },

  async abandonSession(this: SetupSessionContext) {
    if (!this.activeSession || this.loading) return;
    this.loading = true;
    this.error = "";
    try {
      await completeSession(this.activeSession.sessionId, "ABANDONED");
      if (this.activeSessionLocal) this.$store.game.reset();
      this.showActiveSessionModal = false;
      this.activeSession = null;
    } catch {
      this.error = "Could not abandon session. Try again.";
    } finally {
      this.loading = false;
    }
  },

  removeGuest(this: SetupSessionContext, index: number) {
    this.guests.splice(index, 1);
  },

  removeBot(this: SetupSessionContext) {
    this.bot = null;
  },
};

/**
 * The part of every setup controller that never varies by game: the modal,
 * alert and guest/bot chooser state, and the methods that reconcile a
 * recovered active session, retry that, continue, leave or abandon it. Spread the
 * result into the controller's returned object. Each call returns fresh
 * state, so two controllers never share `guests` or `bot`.
 *
 * A session held elsewhere opens the same modal with `activeSessionLocal`
 * false: it cannot be continued here, only abandoned or left alone, and the
 * picker stays hidden while it is ACTIVE (single active session, D118; D460).
 *
 * With an opponent, `beginStart()` (the form's submit) opens the
 * who-throws-first step instead of starting; its result lands in
 * `starterIndex` and then calls `start()`, which seats the starter first.
 *
 * `start()`, `init()` and `addGuest()`/`addBot()` stay in each controller;
 * they differ per game.
 */
export function createSetupSession(options: {
  gameTypeKey: string;
  playHref: string;
}) {
  const { gameTypeKey, playHref } = options;

  return {
    loading: false,
    error: "",
    activeSession: null as SessionActiveData | null,
    activeSessionLocal: false,
    showActiveSessionModal: false,
    loadingReconciliation: false,
    guests: [] as { displayName: string }[],
    showAddGuestModal: false,
    newGuestName: "",
    bot: null as { level: number } | null,
    showOpponentChooser: false,
    pendingBotLevel: DEFAULT_BOT_LEVEL as number,
    showBotLevelPicker: false,
    starterOpen: false,
    starterIndex: 0 as 0 | 1,

    ...STARTER_METHODS,
    ...activeSessionMethods(gameTypeKey, playHref),
    ...LEAVE_METHODS,
  };
}
