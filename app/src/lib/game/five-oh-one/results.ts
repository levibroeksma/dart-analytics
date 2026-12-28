import {
  legBarCount,
  setLegScoresText,
  setScoreText,
} from "@lib/game/five-oh-one-match";
import { matchWinnerName } from "@lib/game/match-result-text";
import { legResultsOf } from "@modules/game/five-oh-one.engine.module";
import { x01RulesOf } from "@modules/game/x01-rules.module";
import { fiveOhOneSeatResult } from "./seat-result";
import type {
  FiveOhOnePlayContext,
  FiveOhOneResultsSnapshot,
  SeatFact,
} from "@lib/types";

/** The results snapshot's match-format fields: leg bars, sets tally, per-set leg scores. */
function matchSnapshotFields(
  context: FiveOhOnePlayContext,
): Pick<FiveOhOneResultsSnapshot, "legBarCount" | "setScore" | "setLegScores"> {
  const config = context.$store.game.configSnapshot!;
  const state = context.state();
  const seats = context.$store.game.seats;
  return {
    legBarCount: legBarCount(config, state),
    setScore: setScoreText(config, state, seats),
    setLegScores: setLegScoresText(config, state, seats),
  };
}

/**
 * The match-summary modal's whole snapshot, taken once the config is loaded: every seat's own row,
 * plus the winning side — `null` for a solo session (one seat can't have a
 * side to compare against, so there is nothing to declare a winner over)
 * even though the engine's own fold always names a `sideKey` once the match
 * is won. Also carries the leg bar count (`legBarCount`) and, with sets on,
 * the sets tally and per-set leg scores.
 */
export function fiveOhOneResults(
  context: FiveOhOnePlayContext,
): FiveOhOneResultsSnapshot {
  const { configSnapshot, inputModeKey, seats, stages, turns } =
    context.$store.game;
  const config = configSnapshot!;
  const legResults = legResultsOf({ stages, turns }, config);
  const rules = x01RulesOf(config);
  return {
    ...matchSnapshotFields(context),
    isSpeed: context.isSpeed(),
    winningSideKey:
      seats.length >= 2 ? (context.state()?.winningSideKey ?? null) : null,
    seats: seats.map((seat) =>
      fiveOhOneSeatResult(
        seat,
        turns,
        context.legsWonFor(seat.participantRef),
        config.maxDartsPerTurn,
        inputModeKey,
        legResults,
        config.startingScore,
        rules,
      ),
    ),
  };
}

/** The results title: time for Speed 501, else the winner. */
export function fiveOhOneResultsTitle(
  snapshot: FiveOhOneResultsSnapshot | null,
  seats: readonly SeatFact[],
): string {
  if (snapshot?.isSpeed) return "Time's up!";
  const winner = matchWinnerName(seats, snapshot?.winningSideKey ?? null);
  return winner ? `${winner} wins the match!` : "Match complete";
}
