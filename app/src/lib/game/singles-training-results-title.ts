import { matchWinnerName } from "./match-result-text";

/**
 * Singles Training's results title, keyed off the owner's own per-seat
 * `status` rather than the match-level `winningSideKey` — under HARD/EXTREME
 * elimination a seat can read `LOST` while the other reads `WON` from the
 * same match, so the generic {@link matchWinnerName} compare only covers the
 * remaining COMPLETE/no-decided-winner case. A timed run names the run and the
 * target the clock stopped it on.
 */
export function singlesTrainingResultsTitle(
  seats: readonly {
    participantRef: string;
    sideKey: string;
    displayName: string;
    participantTypeKey: "PLAYER" | "GUEST" | "DARTBOT";
  }[],
  resultsSnapshot:
    | {
        seats: readonly {
          participantRef: string;
          status: "COMPLETE" | "TIE" | "WON" | "LOST";
          timed?: { runNumber: number; targetAtEnd: string } | null;
        }[];
        winningSideKey: string | null;
      }
    | null
    | undefined,
): string {
  const ownerRef = seats.find(
    (seat) => seat.participantTypeKey === "PLAYER",
  )?.participantRef;
  const ownerResult = resultsSnapshot?.seats.find(
    (seat) => seat.participantRef === ownerRef,
  );

  if (ownerResult?.timed) {
    const { runNumber, targetAtEnd } = ownerResult.timed;
    return `Time — run ${runNumber}, on ${targetAtEnd}`;
  }
  if (ownerResult?.status === "LOST") {
    return "Game over";
  }
  if (ownerResult?.status === "WON") {
    const loser = seats.find(
      (seat) => seat.sideKey !== resultsSnapshot?.winningSideKey,
    );
    return `${loser?.displayName} missed the target.`;
  }
  if (ownerResult?.status === "TIE") return "It's a tie!";

  const winner = matchWinnerName(
    seats,
    resultsSnapshot?.winningSideKey ?? null,
  );
  return winner ? `${winner} wins!` : "Session complete";
}
