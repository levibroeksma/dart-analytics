import { tennisMatchPlay } from "@lib/game/tennis-darts-play.data";
import {
  AcesEngine,
  acesValue,
  foldAcesState,
  isAcesAce,
} from "@modules/game/aces.engine.module";
import { inHalf } from "@modules/game/tennis-match.module";

/** Aces play page (`aces.md`): the Tennis Darts screens over the Aces engine; a dart in the half or any scoring bull is a hit, as is the server's one-dart Ace. */
export function acesPlay() {
  return tennisMatchPlay(
    { gameTypeKey: "ACES", engineClass: AcesEngine, fold: foldAcesState },
    (dart, half, aced) =>
      (aced && isAcesAce(dart)) || (inHalf(dart, half) && acesValue(dart) > 0),
  );
}
