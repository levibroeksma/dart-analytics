import { joinSubtitle } from "@lib/game/play-subtitle";
import type { FiveOhOneAnySnapshot, Seated, SeatFact } from "@lib/types";
import { foldFiveOhOneState } from "@modules/game/five-oh-one.engine.module";
import {
  fiveOhOneRaceLabel,
  matchFormatOf,
  matchPositionOf,
} from "@modules/game/match-format.module";
import type {
  EngineFacts,
  FiveOhOneSideState,
  SessionProgress,
} from "@modules/types";
import { big } from "./progress-kit";

/** The owning player's seat: the first PLAYER seat, else the first seat. */
function ownSeatOf(seats: readonly SeatFact[]): SeatFact {
  return seats.find((seat) => seat.participantTypeKey === "PLAYER") ?? seats[0];
}

/** The player's sets (or legs, without sets) and the best other side's; blank when alone. */
function tallyText(
  sides: readonly FiveOhOneSideState[],
  ownSideKey: string,
  won: "setsWon" | "legsWon",
): string {
  if (sides.length < 2) return "";
  const best = (own: boolean) =>
    Math.max(
      0,
      ...sides
        .filter((side) => (side.sideKey === ownSideKey) === own)
        .map((side) => side[won]),
    );
  return `${best(true)}–${best(false)}`;
}

function fiveOhOne(
  config: Seated<FiveOhOneAnySnapshot>,
  facts: EngineFacts,
): SessionProgress {
  const state = foldFiveOhOneState(facts, config);
  const position = matchPositionOf(facts.stages);
  const own = ownSeatOf(config.seats);
  const opponents = config.seats
    .filter((seat) => seat.sideKey !== own.sideKey)
    .map((seat) => seat.displayName);
  const won = matchFormatOf(config).sets === null ? "legsWon" : "setsWon";
  return {
    detail: joinSubtitle([
      opponents.length > 0 ? `vs ${opponents.join(" & ")}` : "",
      position.set === null ? "" : `Set ${position.set}`,
      `Leg ${position.leg}`,
      fiveOhOneRaceLabel(config),
      tallyText(state.sides, own.sideKey, won),
    ]),
    big: big(
      state.seats.find((seat) => seat.participantRef === own.participantRef)
        ?.remainingScore,
      "TO GO",
    ),
  };
}

/** Session summaries of 501, by ruleset version. */
export const fiveOhOneProgress = {
  "501_V1": fiveOhOne,
  "501_V2": fiveOhOne,
  "501_V3": fiveOhOne,
};
