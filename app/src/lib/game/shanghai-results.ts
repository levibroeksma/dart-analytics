import { accuracyDisplay } from "@lib/game/play-visit-stats";
import { matchWinnerName, timedRunsTitle } from "@lib/game/match-result-text";
import {
  activeNumberOf,
  numberAtVisit,
  roundOf,
  zoneBucketOf,
} from "@modules/game/shanghai.engine.module";
import type { SeatFact } from "@lib/types";
import type { ShanghaiSeatState, TurnFact } from "@modules/types";
import type { ShanghaiResultsSnapshot, ShanghaiSeatResult } from "./types";

const NO_RUN = "–";

/** A timed seat's highest finished run; a dash before the first, blank in an untimed game. */
export function shanghaiBestRunLabel(seat: ShanghaiSeatState): string {
  if (seat.runs === undefined) return "";
  return seat.runs.completed === 0 ? NO_RUN : String(seat.runs.best);
}

/**
 * One seat's own results stats, replayed from its own darts in `turns` — a
 * seat's `targetIndex`/`totalScore` (from `finalState`) name where it ended
 * and its final score, but not its per-dart accuracy or zone breakdown,
 * which need each dart's own round at the time it was thrown. Every one of
 * a seat's own turns holds exactly 3 darts by the time a session is fully
 * complete (Shanghai has no early-visit-end rule), so grouping the seat's
 * flattened darts into 3s in throw order reproduces its round-by-round
 * history exactly.
 */
export function shanghaiSeatResult(
  seat: ShanghaiSeatState,
  turns: readonly TurnFact[],
): ShanghaiSeatResult {
  const seatDarts = turns
    .filter((turn) => turn.participantRef === seat.participantRef)
    .flatMap((turn) => turn.darts);

  const hits = seatDarts.filter(
    (dart, index) =>
      dart.hitTargetNumber === numberAtVisit(seat, Math.floor(index / 3)),
  ).length;
  const buckets = seatDarts.map((dart) => zoneBucketOf(dart.hitZoneKey));
  const inBucket = (wanted: (typeof buckets)[number]) =>
    buckets.filter((bucket) => bucket === wanted).length;

  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    score: seat.totalScore,
    round: roundOf(seat),
    accuracy: accuracyDisplay(hits, seatDarts.length),
    trebles: inBucket("TREBLE"),
    doubles: inBucket("DOUBLE"),
    singles: inBucket("SINGLE"),
    ...(seat.runs === undefined
      ? {}
      : {
          runs: seat.runs.completed,
          bestRun: shanghaiBestRunLabel(seat),
          targetAtEnd: String(activeNumberOf(seat)),
        }),
  };
}

/** The results title: a timed game's runs, a tie, or the winner and whether a Shanghai won it. */
export function shanghaiResultsTitle(
  snapshot: ShanghaiResultsSnapshot,
  seats: readonly SeatFact[],
): string {
  const [seat] = snapshot.seats;
  const timed = timedRunsTitle(seat?.runs, seat?.targetAtEnd);
  if (timed) return timed;
  if (snapshot.status === "TIE") return "Tie — same score!";
  const winner = matchWinnerName(seats, snapshot.winningSideKey);
  const isShanghai = snapshot.status === "SHANGHAI";
  if (!winner) return isShanghai ? "Shanghai!" : "Session complete";
  return isShanghai ? `${winner} hits a Shanghai!` : `${winner} wins!`;
}
