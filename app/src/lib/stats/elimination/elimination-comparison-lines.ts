import {
  meanTile,
  ratioTile,
  withTone,
} from "@lib/stats/sections/comparison-tile";
import type { EliminationComparison, TonedTile } from "@lib/types";
import type { EliminationGameKey } from "@modules/types";

const NO_GAMES = "No finished games yet";
const NO_DARTS = "No darts yet";

const GAME_TILES: Record<
  EliminationGameKey,
  (c: EliminationComparison) => TonedTile[]
> = {
  KILLER: (c) => [
    withTone(
      meanTile("Darts to Killer", c.dartsToKiller, "Not a Killer yet", 1),
      "lower",
    ),
    withTone(
      meanTile("Darts per life taken", c.dartsPerLife, "No lives taken", 1),
      "lower",
    ),
    withTone(
      meanTile("Lives lost per game", c.livesLost, NO_GAMES, 1),
      "lower",
    ),
  ],
  FOLLOW_THE_LEADER: (c) => [
    withTone(
      ratioTile("Match rate", c.matchRate, "No match visits yet"),
      "higher",
    ),
    withTone(
      meanTile("Darts per match", c.matchDarts, "No matches yet", 1),
      "lower",
    ),
    withTone(
      meanTile("Lives lost per game", c.livesLost, NO_GAMES, 1),
      "lower",
    ),
  ],
  PRISONER: (c) => [
    withTone(ratioTile("Advance rate", c.advance, NO_DARTS), "higher"),
    withTone(ratioTile("Prison rate", c.prison, NO_DARTS), "lower"),
    withTone(
      meanTile("Numbers completed per game", c.reached, NO_GAMES, 1),
      "higher",
    ),
  ],
};

/** `game`'s four comparison tiles, win rate first, each with its change once both periods reach `MIN_TARGET_SAMPLE`, coloured by direction: fewer darts, lives lost and prison darts are better. */
export function eliminationTiles(
  game: EliminationGameKey,
  c: EliminationComparison,
): TonedTile[] {
  return [
    withTone(ratioTile("Win rate", c.wins, NO_GAMES), "higher"),
    ...GAME_TILES[game](c),
  ];
}
