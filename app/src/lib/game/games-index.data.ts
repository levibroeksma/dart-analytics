import {
  GAME_CARDS,
  GAME_GROUPS,
  cardPlayers,
  visibleGames,
} from "@lib/game/rulesets/games-visibility";
import {
  activeFilterCount,
  copyFilter,
  emptyFilter,
  filterChips,
  matchesFilter,
  orderRanks,
  withoutChip,
} from "@lib/game/games-filter";
import { toggled } from "@lib/catalog/filter";
import { fetchCatalogTags } from "@client/api/catalog";
import { cardTags } from "@lib/catalog/tags";
import type {
  CatalogTag,
  CatalogTagSet,
  CatalogTagsResponse,
  DifficultyLevel,
  GameCardFacts,
  GameGroupKey,
  GameSectionKey,
  GamesFilter,
  GamesIndexContext,
  GamesOrder,
  OpponentKey,
  PlayerCount,
  RulesetVersionKey,
} from "@lib/types";

const ANALYTICS_CAPTURE_MODE_KEY = "ANALYTICS";

/** A card's own tag set when it has one, else its game type's Standalone set. */
function cardSet(
  tags: CatalogTagsResponse | null,
  gameTypeKey: string,
  cardKey: string | undefined,
): CatalogTagSet | undefined {
  const own = cardKey === undefined ? undefined : tags?.cards?.[cardKey];
  return own ?? tags?.games[gameTypeKey]?.standalone;
}

const cardByKey = new Map(
  GAME_CARDS.map((card) => [card.rulesetVersionKey as string, card]),
);

/** `GAME_CARDS` keys that pass a filter, among those the mode shows. */
function passing(context: GamesIndexContext, filter: GamesFilter): string[] {
  return GAME_CARDS.filter(
    (card) =>
      context.isVisible(card.rulesetVersionKey) &&
      matchesFilter(context.facts(card.rulesetVersionKey), filter),
  ).map((card) => card.rulesetVersionKey);
}

/** `gamesIndex`'s methods; each reads its instance through `this`. */
const gamesIndexMethods = {
  /** The tags fetch's rejection is swallowed on purpose: cards degrade to untagged. */
  async init(this: GamesIndexContext) {
    void fetchCatalogTags().then(
      (tags) => {
        this.catalogTags = tags;
        this.tagsLoading = false;
      },
      () => {
        this.tagsLoading = false;
      },
    );
    await this.$store.activeSessions.load();
    this.activeRulesetKeys = this.$store.activeSessions.sessions
      .map((session) => session.rulesetVersionKey)
      .filter((key) => key !== null);
    this.sessionsLoading = false;
  },

  gameTags(
    this: GamesIndexContext,
    gameTypeKey: string,
    cardKey?: string,
  ): CatalogTag[] {
    const set = cardSet(this.catalogTags, gameTypeKey, cardKey);
    return set ? cardTags(set, "game") : [];
  },

  gameLevel(
    this: GamesIndexContext,
    gameTypeKey: string,
    cardKey?: string,
  ): DifficultyLevel | null {
    return (
      cardSet(this.catalogTags, gameTypeKey, cardKey)?.difficultyLevel ?? null
    );
  },

  loading(this: GamesIndexContext) {
    return this.sessionsLoading || this.$store.settings.loading === true;
  },

  isVisible(this: GamesIndexContext, rulesetVersionKey: RulesetVersionKey) {
    const activeKey = this.activeRulesetKeys.includes(rulesetVersionKey)
      ? rulesetVersionKey
      : null;
    return visibleGames(this.$store.settings.captureModeKey, activeKey).some(
      (game) => game.rulesetVersionKey === rulesetVersionKey,
    );
  },

  analyticsMode(this: GamesIndexContext) {
    return this.$store.settings.captureModeKey === ANALYTICS_CAPTURE_MODE_KEY;
  },

  groupVisible(this: GamesIndexContext, groupKey: GameGroupKey) {
    return GAME_CARDS.some(
      (game) => game.group === groupKey && this.isShown(game.rulesetVersionKey),
    );
  },

  /** Binds how many of a group's games show, so `CatalogRows` ends each column at its last one. */
  groupStyle(this: GamesIndexContext, groupKey: GameGroupKey) {
    const shown = GAME_CARDS.filter(
      (game) => game.group === groupKey && this.isShown(game.rulesetVersionKey),
    );
    return { "--count": String(shown.length) };
  },

  sectionVisible(this: GamesIndexContext, sectionKey: GameSectionKey) {
    return GAME_GROUPS.some(
      (group) => group.section === sectionKey && this.groupVisible(group.key),
    );
  },

  facts(this: GamesIndexContext, rulesetVersionKey: string): GameCardFacts {
    const card = cardByKey.get(rulesetVersionKey)!;
    const set = cardSet(
      this.catalogTags,
      card.gameTypeKey,
      card.rulesetVersionKey,
    );
    return {
      title: card.title,
      range: cardPlayers(card),
      level: set?.difficultyLevel ?? null,
      skills: (set?.tags ?? [])
        .filter((tag) => tag.axis === "SKILL")
        .map((tag) => tag.key),
    };
  },

  isShown(this: GamesIndexContext, rulesetVersionKey: RulesetVersionKey) {
    return (
      this.isVisible(rulesetVersionKey) &&
      matchesFilter(this.facts(rulesetVersionKey), this.filter)
    );
  },

  sorted(this: GamesIndexContext) {
    return this.filter.order !== "SUGGESTED";
  },

  rankStyle(this: GamesIndexContext, rulesetVersionKey: string) {
    const ranks = orderRanks(
      GAME_CARDS,
      this.filter.order,
      (card) => this.facts(card.rulesetVersionKey),
      (card) => card.rulesetVersionKey,
    );
    return { order: String(ranks.get(rulesetVersionKey) ?? 0) };
  },

  leadRow(this: GamesIndexContext, rulesetVersionKey: string) {
    const ranks = orderRanks(
      GAME_CARDS.filter((card) => this.isShown(card.rulesetVersionKey)),
      this.filter.order,
      (card) => this.facts(card.rulesetVersionKey),
      (card) => card.rulesetVersionKey,
    );
    return ranks.get(rulesetVersionKey) === 0;
  },

  shownCount(this: GamesIndexContext) {
    return passing(this, this.filter).length;
  },

  visibleCount(this: GamesIndexContext) {
    return passing(this, emptyFilter()).length;
  },

  noMatches(this: GamesIndexContext) {
    return !this.loading() && !this.noneVisible() && this.shownCount() === 0;
  },

  filterCount(this: GamesIndexContext) {
    return activeFilterCount(this.filter);
  },

  filterChips(this: GamesIndexContext) {
    return filterChips(this.filter);
  },

  removeChip(this: GamesIndexContext, key: string) {
    this.filter = withoutChip(this.filter, key);
  },

  clearFilter(this: GamesIndexContext) {
    this.filter = { ...emptyFilter(), order: this.filter.order };
  },

  openSheet(this: GamesIndexContext) {
    this.draft = copyFilter(this.filter);
    this.sheetOpen = true;
  },

  closeSheet(this: GamesIndexContext) {
    this.sheetOpen = false;
  },

  applySheet(this: GamesIndexContext) {
    this.filter = copyFilter(this.draft);
    this.sheetOpen = false;
  },

  resetDraft(this: GamesIndexContext) {
    this.draft = emptyFilter();
  },

  setDraftPlayers(this: GamesIndexContext, players: PlayerCount | null) {
    this.draft.players = players;
  },

  toggleDraftOpponent(this: GamesIndexContext, opponent: OpponentKey) {
    this.draft.opponents = toggled(this.draft.opponents, opponent);
  },

  toggleDraftLevel(this: GamesIndexContext, level: DifficultyLevel) {
    this.draft.levels = toggled(this.draft.levels, level);
  },

  toggleDraftSkill(this: GamesIndexContext, skill: string) {
    this.draft.skills = toggled(this.draft.skills, skill);
  },

  setDraftOrder(this: GamesIndexContext, order: GamesOrder) {
    this.draft.order = order;
  },

  draftCount(this: GamesIndexContext) {
    return passing(this, this.draft).length;
  },

  noneVisible(this: GamesIndexContext) {
    return GAME_CARDS.every((game) => !this.isVisible(game.rulesetVersionKey));
  },
};

/**
 * Games-page state: which cards the player's current app mode leaves visible.
 *
 * Mode comes from the `settings` store, which loads itself; the active sessions
 * come from the shared `activeSessions` store, because a card whose session is still ACTIVE must stay
 * reachable even under a mode its ruleset does not support — the setup page it
 * links to owns the Continue/Abandon recovery flow, and this page is the only
 * way in. `uq_sessions_single_active` keys on `(player_id, game_type_id)`, so
 * more than one session can be active at once and every one of them keeps its
 * own card.
 *
 * A failed fetch falls back to "no active session" rather than blocking the
 * page: the worst case is a card the player must switch modes to reach, which
 * beats an empty games page whenever the network is down.
 *
 * An active session with no ruleset version — a training exercise step, which
 * `v_active_sessions` returns since migration `0033` — gates no card and is
 * dropped here rather than widening `activeRulesetKeys` to hold NULL.
 *
 * `filter` is the applied games filter and `draft` the filter sheet's
 * working copy, applied only by "Show N games". `isShown` is mode
 * visibility plus the filter; `isVisible` stays mode-only, so the "no game
 * supports your mode" notice is never triggered by a filter.
 *
 * The group helpers drive the grouped list's section visibility;
 * the in-progress deck runs in its own `resumeDeck()` scope.
 * `loading()` holds the rows' skeleton until both the sessions fetch and the
 * settings store settle, so the page swaps data in once, in place.
 *
 * The catalog tags load in parallel with the sessions and never gate
 * `loading()`: the cards render their title at once and the pills and meter
 * fill in when the tags arrive; `tagsLoading` holds their skeleton until the
 * fetch settles. A failed tags fetch leaves `catalogTags` null, so `gameTags`
 * is empty and `gameLevel` null — cards stay usable untagged.
 */
export function gamesIndex() {
  return {
    activeRulesetKeys: [] as string[],
    filter: emptyFilter(),
    draft: emptyFilter(),
    sheetOpen: false,
    sessionsLoading: true,
    catalogTags: null as CatalogTagsResponse | null,
    tagsLoading: true,
    ...gamesIndexMethods,
  };
}
