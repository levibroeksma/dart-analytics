import {
  bedRows,
  eliminationCard,
  prisonerResultRows,
} from "@lib/stats/elimination/elimination-cards";
import { eliminationTiles } from "@lib/stats/elimination/elimination-comparison-lines";
import { GAME_TYPE_BY_RULESET } from "@lib/game/rulesets/capabilities";
import { sumElimination } from "@lib/stats/elimination/elimination-comparison";
import { loadGameSection } from "@lib/stats/load-game-section";
import {
  ELIMINATION_GAMES,
  emptyEliminationMetrics,
} from "@modules/stats/sections/elimination.module";
import {
  comparisonSection,
  periodComparison,
} from "@lib/stats/sections/comparison-section";
import type {
  EliminationCard,
  EliminationComparison,
  GameTypeKey,
  RulesetVersionKey,
  TonedTile,
} from "@lib/types";
import type { EliminationGameKey, EliminationMetrics } from "@modules/types";

const NONE = { current: { part: 0, whole: 0 }, previous: null };

const EMPTY_CARD: EliminationCard = {
  comparison: {
    wins: NONE,
    dartsToKiller: NONE,
    dartsPerLife: NONE,
    livesLost: NONE,
    matchRate: NONE,
    matchDarts: NONE,
    advance: NONE,
    prison: NONE,
    reached: NONE,
  } satisfies EliminationComparison,
  beds: [],
  results: [],
};

async function readElimination(
  gameTypeKey: GameTypeKey,
  span: { from: string; to: string },
): Promise<EliminationMetrics> {
  const series = await loadGameSection<EliminationMetrics>(
    gameTypeKey,
    "elimination",
    { ...span, bucket: "none" },
  );
  return sumElimination(series.buckets);
}

const fetchEliminationCard = periodComparison(
  readElimination,
  (current, previous, gameTypeKey) =>
    eliminationCard(gameTypeKey as EliminationGameKey, current, previous),
  EMPTY_CARD,
);

/** The page game's four tiles over `card`, none for a game outside the section. */
function tilesFor(card: EliminationCard, game: string): TonedTile[] {
  const gameTypeKey = GAME_TYPE_BY_RULESET[game as RulesetVersionKey];
  if (!(ELIMINATION_GAMES as readonly string[]).includes(gameTypeKey))
    return [];
  return eliminationTiles(gameTypeKey as EliminationGameKey, card.comparison);
}

/** Alpine scope of the Elimination layout: the page game's win rate and three game tiles over the page period against the preceding period, plus the Follow the Leader bed rows and the Prisoner dart result rows on `card`. */
export function eliminationSection() {
  const section = comparisonSection(fetchEliminationCard, EMPTY_CARD, tilesFor);
  const gameOf = (scope: unknown) =>
    GAME_TYPE_BY_RULESET[
      (scope as { $data?: { game: string } }).$data?.game as RulesetVersionKey
    ];
  const getters = {
    /** Skeleton bed rows while loading: Follow the Leader's beds, none for the other games. */
    get bedSlots(): number {
      return gameOf(this) === "FOLLOW_THE_LEADER"
        ? bedRows(emptyEliminationMetrics()).length
        : 0;
    },
    /** Skeleton result rows while loading: Prisoner's dart results, none for the other games. */
    get resultSlots(): number {
      return gameOf(this) === "PRISONER"
        ? prisonerResultRows(emptyEliminationMetrics()).length
        : 0;
    },
  };
  return Object.defineProperties(
    section,
    Object.getOwnPropertyDescriptors(getters),
  ) as typeof section & typeof getters;
}
