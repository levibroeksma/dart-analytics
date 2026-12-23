import { playCommitDart } from "@lib/game/play-lifecycle";
import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatJudgedPreview,
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  neighboursSeatResult,
  neighboursStandings,
} from "@lib/game/neighbours-seats";
import {
  NEIGHBOURS_TARGETS,
  NeighboursEngine,
  foldNeighboursState,
  isOpen,
  needsPick,
  neighboursMarkingDarts,
  pickChoice,
  targetsMarked,
} from "@modules/game/neighbours.engine.module";
import type {
  DartObservation,
  NeighboursSeatState,
  NeighboursSpecialTarget,
} from "@modules/types";
import type {
  NeighboursCardCell,
  NeighboursPendingPick,
  NeighboursPlayContext,
} from "./types";

/** The three targets after 1-20, with their cell labels. */
const SPECIALS: readonly [NeighboursSpecialTarget, string][] = [
  ["RED_BULL", "RB"],
  ["GREEN_BULL", "GB"],
  ["TRIPLE_20", "T20"],
];

/** A number cell's state: marked, or open; while a pick is held, an offered number is an option or picked. */
function numberState(
  seat: NeighboursSeatState,
  number: number,
  pending: NeighboursPendingPick | null,
): NeighboursCardCell["state"] {
  if (pending?.picks.includes(number)) return "picked";
  if (pending?.options.includes(number)) return "option";
  return isOpen(seat, number) ? "open" : "marked";
}

/** What the pick prompt asks for: the bull's picks, or the Double's neighbour. */
function pickPrompt(pending: NeighboursPendingPick): string {
  const left = pending.count - pending.picks.length;
  if (pending.observation.hitZoneKey === "DOUBLE")
    return `Double · pick a neighbour`;
  const bull =
    pending.observation.hitZoneKey === "INNER_BULL" ? "Red Bull" : "Green Bull";
  return `${bull} · pick ${left} number${left === 1 ? "" : "s"}`;
}

/** `neighboursPlay`'s readouts; each reads its instance through `this`. */
const neighboursPlayReadouts = {
  /** A dart that waits for the player's pick before it is recorded. */
  pending: null as NeighboursPendingPick | null,

  /** Records a dart, holding it first when it offers more numbers than it picks; a dart whose options do not outnumber its picks takes them all. */
  async commitDart(
    this: NeighboursPlayContext,
    observation: DartObservation,
  ): Promise<void> {
    const state = this.state();
    if (!state || this.pending) return;
    const choice = pickChoice(state.seats[state.thrower], observation);
    if (needsPick(choice)) {
      this.pending = { observation, ...choice!, picks: [] };
      return;
    }
    const picks = choice?.options ?? [];
    await playCommitDart(this, {
      ...observation,
      ...(picks.length > 0 && { picks }),
    });
  },

  /** Taps a scorecard cell: while a pick is held, an offered number toggles; the last pick records the dart. */
  async tapCell(this: NeighboursPlayContext, target: number): Promise<void> {
    const pending = this.pending;
    if (!pending || !pending.options.includes(target)) return;
    pending.picks = pending.picks.includes(target)
      ? pending.picks.filter((n) => n !== target)
      : [...pending.picks, target];
    if (pending.picks.length < pending.count) return;
    this.pending = null;
    await playCommitDart(this, {
      ...pending.observation,
      picks: pending.picks,
    });
  },

  /** Final standings, the winner first; empty before results. */
  standings: storedStandings(neighboursStandings),

  state: storeFoldedState(foldNeighboursState),

  /** Each seat's targets marked and darts thrown. */
  ...seatLabelReadouts<
    NeighboursPlayContext,
    NeighboursSeatState,
    "targets" | "darts"
  >({
    targets: (seat) => String(targetsMarked(seat)),
    darts: (seat) => String(seat.darts),
  }),

  /** Play-header subtitle: the card to fill, or the final darts (solo) or targets; blank before the state folds. */
  subtitle(this: NeighboursPlayContext): string {
    const state = this.state();
    if (!state) return "";
    if (state.status !== "COMPLETE")
      return `${NEIGHBOURS_TARGETS} targets · any order`;
    if (state.seats.length === 1)
      return `Card full · ${state.seats[0].darts} darts`;
    return `Final · ${state.seats.map(targetsMarked).join("–")}`;
  },

  /** The card eyebrow: the thrower's targets still open. */
  cardLabel(this: NeighboursPlayContext): string {
    const state = this.state();
    if (!state) return "";
    const open = NEIGHBOURS_TARGETS - targetsMarked(state.seats[state.thrower]);
    return open === 1 ? "1 target open" : `${open} targets open`;
  },

  /** The thrower's 23 cells: 1-20, then the two bulls and Triple 20. */
  cardCells(this: NeighboursPlayContext): NeighboursCardCell[] {
    const state = this.state();
    if (!state) return [];
    const seat = state.seats[state.thrower];
    const numbers = Array.from({ length: 20 }, (_, i) => ({
      target: i + 1,
      label: String(i + 1),
      state: numberState(seat, i + 1, this.pending),
    }));
    const specials = SPECIALS.map(([target, label]) => ({
      target,
      label,
      state: seat.specials.includes(target) ? "marked" : "open",
    })) as NeighboursCardCell[];
    return [...numbers, ...specials];
  },

  /** The caption under the card: the pick to make, or the throws left in the visit. */
  cardCaption(this: NeighboursPlayContext): string {
    const state = this.state();
    if (!state) return "";
    if (state.status === "COMPLETE") return "Card full";
    if (this.pending) return pickPrompt(this.pending);
    const left = state.visitThrows - state.visitDarts;
    return left === 1 ? "1 throw left" : `${left} throws left`;
  },

  /** The visit's darts: a dart that marked a target is a hit, judged from the thrower's card before the visit. */
  previewSegments: seatJudgedPreview(
    foldNeighboursState,
    neighboursMarkingDarts,
  ),
};

/** Neighbours play page. */
export function neighboursPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "NEIGHBOURS",
      rulesetVersionKey: "NEIGHBOURS_V1",
      isEngine: (engine): engine is NeighboursEngine =>
        engine instanceof NeighboursEngine,
      seatResult: neighboursSeatResult,
    },
    neighboursPlayReadouts,
  );
}
