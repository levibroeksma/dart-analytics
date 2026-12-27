import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  bowlsDartsSeatResult,
  bowlsDartsStandings,
} from "@lib/game/bowls-darts-seats";
import {
  BowlsDartsEngine,
  bowlsThrowerOf,
  endLead,
  foldBowlsDartsState,
  scoreEnd,
  segmentOf,
} from "@modules/game/bowls-darts.engine.module";
import type { BowlsDartsSnapshot, Seated } from "@lib/types";
import type { BowlsDartsSeatState, BowlsDartsState } from "@modules/types";
import type { BowlsDartsPlayContext, BowlsEndChip, BowlsEndRow } from "./types";

const DARTS_PER_VISIT = 3;

function nameOf(ctx: BowlsDartsPlayContext, seat: BowlsDartsSeatState) {
  return (
    ctx.$store.game.seats.find(
      (each) => each.participantRef === seat.participantRef,
    )?.displayName ?? ""
  );
}

/** A seat's three chips for the end: each dart's number (`–` when dead), then the darts still to throw. */
function endChips(hits: readonly (number | null)[]): BowlsEndChip[] {
  return Array.from({ length: DARTS_PER_VISIT }, (_, at) => {
    if (at >= hits.length) return { label: "", state: "open" as const };
    const number = hits[at];
    return number === null
      ? { label: "–", state: "dead" as const }
      : { label: String(number), state: "live" as const };
  });
}

/** Whether the end's scoring darts are on the board (the jack is set). */
const inEnd = (state: BowlsDartsState): boolean =>
  state.status === "IN_PROGRESS" && state.phase !== "JACK";

/** `bowlsDartsPlay`'s readouts; each reads its instance through `this`. */
const bowlsDartsPlayReadouts = {
  state: storeFoldedState(foldBowlsDartsState),

  /** Each seat's score and ends won. */
  ...seatLabelReadouts<
    BowlsDartsPlayContext,
    BowlsDartsSeatState,
    "score" | "ends"
  >({
    score: (seat) => String(seat.score),
    ends: (seat) => String(seat.endsWon),
  }),

  /** Final standings, the winner first; empty before results. */
  standings: storedStandings(bowlsDartsStandings),

  /** Play-header subtitle: the end and the target, or the final score; blank before the state folds. */
  subtitle(this: BowlsDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    if (state.status === "COMPLETE")
      return `Final · ${state.seats.map((seat) => seat.score).join("–")}`;
    return `End ${state.end} · First to ${state.target}`;
  },

  /** End panel eyebrow: the end's jack, or `Jack` while it is still to throw. */
  jackLabel(this: BowlsDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    return inEnd(state) ? `Jack ${state.jack}` : "Jack";
  },

  /** Both seats' darts this end, seat order; open chips while the jack is still to throw, and skeleton rows before the state folds. */
  endRows(this: BowlsDartsPlayContext): BowlsEndRow[] {
    const state = this.state();
    if (!state)
      return [0, 1].map(() => ({ name: "", initial: "", chips: endChips([]) }));
    return state.seats.map((seat) => ({
      name: nameOf(this, seat),
      initial: nameOf(this, seat).charAt(0).toUpperCase(),
      chips: endChips(inEnd(state) ? seat.endHits : []),
    }));
  },

  /** End panel caption: who throws the jack (`Sam to throw`), or who leads the end so far and by how many (`Holding · Sam +2`, `Level`). */
  endCaption(this: BowlsDartsPlayContext): string {
    const state = this.state();
    const config = this.$store.game.configSnapshot;
    if (!state || !config || state.status === "COMPLETE") return "";
    if (!inEnd(state))
      return `${nameOf(this, state.seats[bowlsThrowerOf(state)])} to throw`;
    const holding = endLead(
      scoreEnd(
        state.jack ?? 0,
        state.seats.map((seat) => seat.endHits),
        config,
      ),
    );
    if (!holding) return "Level";
    return `Holding · ${nameOf(this, state.seats[holding.seat])} +${holding.points}`;
  },
};

/** Bowls Darts play page; the preview shows a dart in a segment 1–20 as a hit, a bull or a miss as dead. */
export function bowlsDartsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "BOWLS_DARTS",
      rulesetVersionKey: "BOWLS_DARTS_V1",
      settingsVersionKey: "BOWLS_DARTS_V2",
      isEngine: (engine): engine is BowlsDartsEngine =>
        engine instanceof BowlsDartsEngine,
      seatResult: bowlsDartsSeatResult,
      wire: (prior: Seated<BowlsDartsSnapshot>) => ({ target: prior.target }),
      previewHit: (dart) => segmentOf(dart) !== null,
    },
    bowlsDartsPlayReadouts,
  );
}
