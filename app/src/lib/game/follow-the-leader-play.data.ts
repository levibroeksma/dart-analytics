import { playAgainStarterData } from "@lib/game/play-again-starter";
import { matchWinnerName } from "@lib/game/match-result-text";
import { followTheLeaderResultsSnapshot } from "@lib/game/follow-the-leader-results";
import { outOrderNames } from "@lib/game/killer-seats";
import {
  recordMarksMiss,
  recordMarksTap,
  toggleMarksRing,
} from "@lib/game/marks-play.data";
import {
  playUploadAndCompleteSession,
  replayedVersion,
  resumePlayVersion,
  runPlayAgain,
} from "@lib/game/play-lifecycle";
import {
  armHiddenTimer,
  clearHiddenTimer,
  playCommitDart,
  playPreviewSegments,
} from "@lib/game/play-visit";
import {
  boardPlayActions,
  playScreenActions,
  playScreenState,
  forActiveSeat,
  seatStateFor,
} from "@lib/game/play-screen.data";
import { joinSubtitle } from "@lib/game/play-subtitle";
import { bedOf, matchesTarget } from "@modules/game/follow-the-leader-policy";
import {
  FollowTheLeaderEngine,
  foldFollowTheLeaderState,
  followTheLeaderRulesOf,
} from "@modules/game/follow-the-leader.engine.module";
import type {
  FollowTheLeaderSnapshot,
  FollowTheLeaderV2Snapshot,
} from "@lib/types";
import type {
  BedFact,
  DartObservation,
  FollowTheLeaderAction,
  FollowTheLeaderState,
} from "@modules/types";
import type {
  FollowTheLeaderPlayContext,
  FollowTheLeaderResultsSnapshot,
  GamePreviewSegment,
  MarksRing,
} from "./types";

const GAME_TYPE_KEY = "FOLLOW_THE_LEADER";
/** The configs this page plays, one per version. */
type FollowTheLeaderConfig =
  FollowTheLeaderSnapshot | FollowTheLeaderV2Snapshot;

const VERSIONS = {
  rulesetVersionKey: "FOLLOW_THE_LEADER_V1",
  settingsVersionKey: "FOLLOW_THE_LEADER_V2",
  wire: ({ lives }: FollowTheLeaderConfig) => ({ lives }),
} as const;
const STOP_REFUSED = "Stop needs a match first";
const KEEP_REFUSED = "Keep not allowed";
const OPENING_NOTICE = "Opening dart: throw it with your off hand.";
/** The leader's cues, by which setting darts the off hand throws. */
const SETTING_NOTICES = {
  FIRST_DART: {
    set: "Your turn to set: throw one dart to set the new target.",
    rethrow: "That dart missed the board. Throw again to set the target.",
  },
  EVERY_TARGET: {
    set: "Your turn to set: throw one dart with your off hand.",
    rethrow: "That dart missed the board. Throw again with your off hand.",
  },
};
const EMPTY_SEGMENTS: GamePreviewSegment[] = [
  { status: "empty" },
  { status: "empty" },
  { status: "empty" },
];

const RING_WORDS = { SINGLE: "Single", DOUBLE: "Double", TREBLE: "Treble" };

/** The banner text of the bed to match, e.g. `Treble 18` or `Outer bull`, or `Any 18` when every ring matches; blank for none. */
function bedLabel(
  bed: BedFact | null,
  match: FollowTheLeaderV2Snapshot["match"],
): string {
  if (!bed) return "";
  if (match === "ANY_RING") return `Any ${bed.number ?? "bull"}`;
  if (bed.ring === "OUTER_BULL") return "Outer bull";
  if (bed.ring === "INNER_BULL") return "Inner bull";
  return `${RING_WORDS[bed.ring]} ${bed.number}`;
}

function resumeEngine(
  game: FollowTheLeaderPlayContext["$store"]["game"],
): FollowTheLeaderEngine | null {
  return resumePlayVersion(
    game,
    VERSIONS,
    (engine): engine is FollowTheLeaderEngine =>
      engine instanceof FollowTheLeaderEngine,
  );
}

/** `followTheLeaderPlay`'s methods; each reads its instance through `this`. */
const followTheLeaderPlayMethods = {
  state(this: FollowTheLeaderPlayContext): FollowTheLeaderState | null {
    const config = this.$store.game.configSnapshot;
    if (!config) return null;
    return foldFollowTheLeaderState(
      { stages: this.$store.game.stages, turns: this.$store.game.turns },
      config,
    );
  },

  phase(this: FollowTheLeaderPlayContext) {
    return this.state()?.phase ?? "";
  },

  canStop(this: FollowTheLeaderPlayContext): boolean {
    return this.state()?.canStop ?? false;
  },

  keepAllowed(this: FollowTheLeaderPlayContext): boolean {
    return this.state()?.keepAllowed ?? false;
  },

  showKeepPrompt(this: FollowTheLeaderPlayContext): boolean {
    return this.keepAllowed() && !this.setChosen && !this.finished;
  },

  showPad(this: FollowTheLeaderPlayContext): boolean {
    return !this.showKeepPrompt();
  },

  usesBoard(this: FollowTheLeaderPlayContext): boolean {
    return this.$store.game.inputModeKey === "VISUAL_BOARD";
  },

  /** The keypad shows in a keypad session whenever the Keep/Set prompt does not. */
  showTapPad(this: FollowTheLeaderPlayContext): boolean {
    return !this.usesBoard() && this.showPad();
  },

  /** The visual board shows in an active, unpaused board session whenever the Keep/Set prompt does not. */
  showBoard(this: FollowTheLeaderPlayContext): boolean {
    return (
      this.usesBoard() &&
      this.showPad() &&
      !this.finished &&
      !this.$store.game.timerPaused &&
      this.hasActiveSession
    );
  },

  targetLabel(this: FollowTheLeaderPlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    return bedLabel(
      this.state()?.target ?? null,
      followTheLeaderRulesOf(config).match,
    );
  },

  leaderName(this: FollowTheLeaderPlayContext): string {
    const leaderRef = this.state()?.leaderRef;
    if (!leaderRef) return "";
    return (
      this.$store.game.seats.find((seat) => seat.participantRef === leaderRef)
        ?.displayName ?? ""
    );
  },

  openingNotice(this: FollowTheLeaderPlayContext): string {
    return this.phase() === "OPENING" ? OPENING_NOTICE : "";
  },

  /** The leader's setting-turn cue: one dart sets the target, thrown again after an off-board dart; blank otherwise. */
  settingNotice(this: FollowTheLeaderPlayContext): string {
    if (this.phase() !== "LEAD" || this.showKeepPrompt()) return "";
    const state = this.state();
    const last = this.$store.game.turns.at(-1);
    const rethrow =
      !!last &&
      last.participantRef === state?.activeParticipantRef &&
      last.darts.length === 1;
    const { offHand } = followTheLeaderRulesOf(
      this.$store.game.configSnapshot!,
    );
    return SETTING_NOTICES[offHand][rethrow ? "rethrow" : "set"];
  },

  /** Play-header subtitle: `TARGET: Treble 18`; blank until a target is set. */
  subtitle(this: FollowTheLeaderPlayContext): string {
    const label = this.targetLabel();
    return joinSubtitle(label ? [`TARGET: ${label}`] : []);
  },

  livesLabelFor(this: FollowTheLeaderPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat ? String(seat.lives) : "";
  },

  livesLabel(this: FollowTheLeaderPlayContext): string {
    return forActiveSeat(this, (ref) => this.livesLabelFor(ref), "");
  },

  /** `OUT` once eliminated, `LEADER` for the seat that set the target, else `—`. */
  statusLabelFor(this: FollowTheLeaderPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    if (!seat) return "";
    if (seat.out) return "OUT";
    return this.state()?.leaderRef === seatRef ? "LEADER" : "—";
  },

  statusLabel(this: FollowTheLeaderPlayContext): string {
    return forActiveSeat(this, (ref) => this.statusLabelFor(ref), "");
  },

  isBullVisit(): boolean {
    return false;
  },

  /** The open (or last) visit's darts: a dart that matches the target is a hit, anything else a miss; a setting dart carries no verdict, so its slots stay empty. */
  previewSegments(this: FollowTheLeaderPlayContext): GamePreviewSegment[] {
    const state = this.state();
    const target = state?.target ?? null;
    const last = this.$store.game.turns.at(-1);
    const settingTurn =
      !!last &&
      last.darts.length === 1 &&
      (state?.leaderRef == null || last.participantRef === state.leaderRef);
    if (settingTurn) return EMPTY_SEGMENTS.map((segment) => ({ ...segment }));
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart: DartObservation) =>
        matchesTarget(
          bedOf(dart),
          target,
          followTheLeaderRulesOf(this.$store.game.configSnapshot!).match,
        )
          ? "hit"
          : "miss",
    );
  },

  setRing(this: FollowTheLeaderPlayContext, ring: MarksRing) {
    toggleMarksRing(this, ring);
  },

  async recordNumber(this: FollowTheLeaderPlayContext, n: number) {
    await recordMarksTap(this, n);
  },

  async recordBull(this: FollowTheLeaderPlayContext) {
    await recordMarksTap(this, 25);
  },

  async recordMiss(this: FollowTheLeaderPlayContext) {
    await recordMarksMiss(this);
  },

  async commitDart(
    this: FollowTheLeaderPlayContext,
    observation: DartObservation,
  ) {
    if (this.showKeepPrompt()) return;
    const before = this.$store.game.turns;
    await playCommitDart(this, observation);
    if (this.$store.game.turns !== before) this.setChosen = false;
  },

  async commitAction(
    this: FollowTheLeaderPlayContext,
    action: FollowTheLeaderAction,
  ) {
    if (!this.engine || this.finished) return;
    if (this.$store.game.timerPaused) return;
    try {
      this.engine.record(action);
    } catch (err: unknown) {
      this.error = (err as Error).message;
      return;
    }
    this.error = "";
    this.setChosen = false;
    const facts = this.engine.facts();
    this.$store.game.recordFacts(facts);
    armHiddenTimer(this, facts.turns);
    if (this.engine.isComplete()) {
      this.finished = true;
      this.completionStatus = "pending";
      await this.uploadAndCompleteSession();
    }
  },

  async stop(this: FollowTheLeaderPlayContext) {
    if (!this.canStop()) {
      this.error = STOP_REFUSED;
      return;
    }
    await this.commitAction({ kind: "STOP" });
  },

  async keep(this: FollowTheLeaderPlayContext) {
    if (!this.keepAllowed()) {
      this.error = KEEP_REFUSED;
      return;
    }
    await this.commitAction({ kind: "KEEP" });
  },

  chooseSet(this: FollowTheLeaderPlayContext) {
    this.setChosen = true;
  },

  async undoVisit(this: FollowTheLeaderPlayContext) {
    if (!this.engine || this.finished) return;
    if (!this.engine.undo()) return;
    clearHiddenTimer(this);
    this.$store.game.recordFacts(this.engine.facts());
    this.error = "";
    this.setChosen = false;
  },

  uploadAndCompleteSession(this: FollowTheLeaderPlayContext): Promise<void> {
    return playUploadAndCompleteSession(this, followTheLeaderResultsSnapshot);
  },

  resultsTitle(this: FollowTheLeaderPlayContext): string {
    const snapshot = this.resultsSnapshot;
    if (!snapshot) return "Session complete";
    const winner = matchWinnerName(
      this.$store.game.seats,
      snapshot.winningSideKey,
    );
    return winner ? `${winner} wins!` : "Session complete";
  },

  outOrderLabel(this: FollowTheLeaderPlayContext): string {
    const snapshot = this.resultsSnapshot;
    if (!snapshot) return "";
    return outOrderNames(snapshot.outOrder, this.$store.game.seats);
  },

  /** Replays the same version and settings, seating the chosen starter first. */
  playAgain(this: FollowTheLeaderPlayContext) {
    const { key, buildOverrides } = replayedVersion<FollowTheLeaderConfig>(
      this.$store.game.rulesetVersionKey,
      VERSIONS,
    );
    return runPlayAgain(
      this,
      GAME_TYPE_KEY,
      key,
      (engine) => (engine instanceof FollowTheLeaderEngine ? engine : null),
      buildOverrides,
      () => {
        this.setChosen = false;
      },
    );
  },
};

export function followTheLeaderPlay() {
  return {
    ...playScreenState<FollowTheLeaderEngine, FollowTheLeaderResultsSnapshot>(),
    ...playAgainStarterData(),
    ...boardPlayActions<FollowTheLeaderConfig, FollowTheLeaderEngine>({
      gameTypeKey: GAME_TYPE_KEY,
      resume: resumeEngine,
    }),
    ...playScreenActions(),
    ring: "SINGLE" as MarksRing,
    setChosen: false,
    ...followTheLeaderPlayMethods,
  };
}
