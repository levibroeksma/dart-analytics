import {
  CRICKET_OBJECTIVES,
  foldCricketState,
} from "@modules/game/cricket.engine.module";
import {
  MICKEY_MOUSE_OBJECTIVES,
  foldMickeyMouseState,
} from "@modules/game/mickey-mouse.engine.module";
import {
  TACTICS_OBJECTIVES,
  foldTacticsState,
} from "@modules/game/tactics.engine.module";
import { seatProgress, soloOr } from "./progress-kit";

const objectives = (list: readonly unknown[]) => `${list.length} objectives`;

const cricket = seatProgress({
  fold: foldCricketState,
  value: "dartsThrown",
  label: "DARTS",
  detail: ({ config }) => [
    soloOr(config, "1v1"),
    objectives(CRICKET_OBJECTIVES),
  ],
});

const tactics = seatProgress({
  fold: foldTacticsState,
  value: "dartsThrown",
  label: "DARTS",
  detail: ({ config }) => [
    soloOr(config, "1v1"),
    objectives(TACTICS_OBJECTIVES),
  ],
});

const mickeyMouse = seatProgress({
  fold: foldMickeyMouseState,
  value: "dartsThrown",
  label: "DARTS",
  detail: () => ["Solo", objectives(MICKEY_MOUSE_OBJECTIVES)],
});

/** Session summaries of the marks games, by ruleset version. */
export const marksProgress = {
  CRICKET_V1: cricket,
  CRICKET_V2: cricket,
  CRICKET_V3: cricket,
  TACTICS_V1: tactics,
  TACTICS_V2: tactics,
  TACTICS_V3: tactics,
  MICKEY_MOUSE_V1: mickeyMouse,
};
