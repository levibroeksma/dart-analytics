import {
  finalLine,
  hitsCell,
  observationsOf,
  progressLabel,
  seatIn,
  seatsOf,
  valueCell,
} from "@lib/stats/replay-presenters/shared";
import {
  applyAroundTheClockDart,
  isClockHit,
} from "@modules/game/around-the-clock-dart.module";
import {
  activeTargetOf as clockTargetOf,
  rulesOf,
} from "@modules/game/around-the-clock-rules.module";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import { foldSeatSteps } from "@modules/game/seat-state.module";
import { activeTargetOf as shanghaiTargetOf } from "@modules/game/shanghai.engine.module";
import {
  activeTargetOf as singlesTargetOf,
  applySinglesTrainingDart,
  bestRunOf,
} from "@modules/game/singles-training.engine.module";
import type { AroundTheClockEngineConfig, ReplayPresenter } from "@lib/types";
import type {
  AroundTheClockSeatState,
  ShanghaiSeatState,
  SinglesTrainingSeatState,
} from "@modules/types";

type SinglesConfig = Parameters<typeof applySinglesTrainingDart>[0];

/**
 * Singles Training, read as `singles-training-play.data.ts` does
 * (`currentTargetLabelFor`; a dart is a hit when it scored, as its preview
 * marks it), each dart replayed from the seat's state before the visit. The
 * replay drops a timed seat's `runs`, so a run that ends on the visit keeps
 * its points instead of restarting at zero.
 */
export const SINGLES: ReplayPresenter = {
  turn({ turn, before, after }, snapshot) {
    const config = snapshot as unknown as SinglesConfig;
    const { runs, ...run } = seatIn<SinglesTrainingSeatState>(
      before,
      turn.participantRef,
    );
    const steps = foldSeatSteps<SinglesTrainingSeatState>(
      observationsOf(turn),
      run,
      (state, observation) =>
        applySinglesTrainingDart(config, state, observation),
    );
    const seat = seatIn<SinglesTrainingSeatState>(after, turn.participantRef);
    return [
      ...(runs ? [valueCell("Run", runs.ended + 1)] : []),
      valueCell("Target", boardTargetLabel(singlesTargetOf(seat, config))),
      hitsCell(
        steps.map((step) => step.after.totalPoints > step.before.totalPoints),
      ),
    ];
  },
  session(steps, snapshot) {
    const config = snapshot as unknown as SinglesConfig;
    const last = steps.at(-1)?.after;
    if (last && seatsOf<SinglesTrainingSeatState>(last)[0]?.runs)
      return finalLine<SinglesTrainingSeatState>(steps, "Best run", bestRunOf);
    return finalLine<SinglesTrainingSeatState>(steps, "Progress", (seat) =>
      progressLabel(
        seat.status,
        boardTargetLabel(singlesTargetOf(seat, config)),
      ),
    );
  },
};

/**
 * Shanghai, read as `shanghai-play.data.ts` does (`currentTargetLabelFor`;
 * a dart is a hit when it landed on the round's number).
 */
export const SHANGHAI: ReplayPresenter = {
  turn({ turn, before, after }) {
    const aimed = shanghaiTargetOf(
      seatIn<ShanghaiSeatState>(before, turn.participantRef),
    );
    const seat = seatIn<ShanghaiSeatState>(after, turn.participantRef);
    return [
      valueCell("Target", boardTargetLabel(shanghaiTargetOf(seat))),
      hitsCell(
        turn.darts.map(
          (dart) =>
            aimed.kind === "NUMBER" && dart.hitTargetNumber === aimed.number,
        ),
      ),
    ];
  },
  session: (steps) =>
    finalLine<ShanghaiSeatState>(steps, "Progress", (seat) =>
      progressLabel(seat.status, boardTargetLabel(shanghaiTargetOf(seat))),
    ),
};

/**
 * Around the Clock, read as `around-the-clock-play.data.ts` does
 * (`labelOf`; `replayHits` judges each dart against the target active when
 * it was thrown), each dart replayed from the seat's state before the visit.
 */
export const AROUND_THE_CLOCK: ReplayPresenter = {
  turn({ turn, before, after }, snapshot) {
    const config = snapshot as unknown as AroundTheClockEngineConfig;
    const rules = rulesOf(config);
    const steps = foldSeatSteps(
      observationsOf(turn),
      seatIn<AroundTheClockSeatState>(before, turn.participantRef),
      (state, observation) =>
        applyAroundTheClockDart(state, observation, rules),
    );
    const seat = seatIn<AroundTheClockSeatState>(after, turn.participantRef);
    return [
      valueCell("Target", boardTargetLabel(clockTargetOf(seat, config))),
      ...(seat.lives === undefined ? [] : [valueCell("Lives", seat.lives)]),
      hitsCell(
        steps.map((step) =>
          isClockHit(
            rules,
            clockTargetOf(step.before, config),
            step.observation,
          ),
        ),
      ),
    ];
  },
  session(steps, snapshot) {
    const config = snapshot as unknown as AroundTheClockEngineConfig;
    return finalLine<AroundTheClockSeatState>(steps, "Progress", (seat) =>
      progressLabel(seat.status, boardTargetLabel(clockTargetOf(seat, config))),
    );
  },
};
