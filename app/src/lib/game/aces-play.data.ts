import { tennisMatchPlay } from "@lib/game/tennis-darts-play.data";
import {
  AcesEngine,
  acesValue,
  foldAcesState,
  isAcesAce,
} from "@modules/game/aces.engine.module";

/** Aces play page (`aces.md`): the Tennis Darts screens over the Aces engine; every scoring dart counts, so it is a hit, as is the server's one-dart Ace. */
export function acesPlay() {
  return tennisMatchPlay(
    {
      gameTypeKey: "ACES",
      rulesetVersionKey: "ACES_V1",
      engineClass: AcesEngine,
      fold: foldAcesState,
    },
    (dart, _half, aced) => (aced && isAcesAce(dart)) || acesValue(dart) > 0,
  );
}
