import { foldFollowTheLeaderState } from "@modules/game/follow-the-leader.engine.module";
import { foldHareAndHoundsState } from "@modules/game/hare-and-hounds.engine.module";
import { foldKillerState } from "@modules/game/killer.engine.module";
import { foldPrisonerState } from "@modules/game/prisoner.engine.module";
import { foldSteeplechaseState } from "@modules/game/steeplechase.engine.module";
import { seatProgress, soloOr } from "./progress-kit";

const killer = seatProgress({
  fold: foldKillerState,
  value: "lives",
  label: "LIVES",
  detail: ({ seat }) => ["1v1", seat?.killer ? "Killer" : "Not Killer"],
});

const followTheLeader = seatProgress({
  fold: foldFollowTheLeaderState,
  value: "lives",
  label: "LIVES",
  detail: () => ["1v1", "Follow the Leader"],
});

const prisoner = seatProgress({
  fold: foldPrisonerState,
  value: "held",
  label: "DARTS",
  detail: () => ["1v1", "Prisoner"],
});

const hareAndHounds = seatProgress({
  fold: foldHareAndHoundsState,
  value: "number",
  label: "ON",
  detail: ({ seat }) => ["1v1", seat?.role === "HOUND" ? "Hound" : "Hare"],
});

const steeplechase = seatProgress({
  fold: foldSteeplechaseState,
  value: "cleared",
  label: "CLEARED",
  detail: ({ seat, config }) => [
    soloOr(config),
    seat?.target === 25 ? "On the bull" : `On ${seat?.target ?? 20}`,
  ],
});

/** Session summaries of the chases round the board and the games of lives, by ruleset version. */
export const duelProgress = {
  KILLER_V1: killer,
  FOLLOW_THE_LEADER_V1: followTheLeader,
  FOLLOW_THE_LEADER_V2: followTheLeader,
  PRISONER_V1: prisoner,
  PRISONER_V2: prisoner,
  HARE_AND_HOUNDS_V1: hareAndHounds,
  HARE_AND_HOUNDS_V2: hareAndHounds,
  STEEPLECHASE_V1: steeplechase,
  STEEPLECHASE_V2: steeplechase,
};
