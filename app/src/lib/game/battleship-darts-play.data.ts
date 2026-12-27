import { playCommitDart, playPreviewSegments } from "@lib/game/play-lifecycle";
import { seatLabelReadouts } from "@lib/game/play-screen.data";
import {
  seatRaceBoardPlay,
  storeFoldedState,
  storedStandings,
} from "@lib/game/seat-race-play";
import {
  battleshipDartsSeatResult,
  battleshipDartsStandings,
  hitRateLabel,
} from "@lib/game/battleship-darts-seats";
import {
  BattleshipDartsEngine,
  battleshipFleetOf,
  foldBattleshipDartsState,
  onTheGrid,
  readDeclaration,
  shipsAfloat,
  shipsIn,
} from "@modules/game/battleship-darts.engine.module";
import type {
  BattleshipDartsSeatState,
  BattleshipDartsState,
  BattleshipShipKey,
  DartObservation,
} from "@modules/types";
import type {
  BattleshipDartsPlayContext,
  BattleshipShipChip,
  GamePreviewSegment,
} from "./types";

type Call = BattleshipDartsPlayContext["call"];

type Fleet = ReturnType<typeof battleshipFleetOf>;

/** The fleet this game is played with. */
const fleetOf = (context: BattleshipDartsPlayContext): Fleet =>
  battleshipFleetOf(context.$store.game.configSnapshot ?? {});

const labelOf = (fleet: Fleet, ship: BattleshipShipKey) =>
  fleet.find((each) => each.ship === ship)!.label;

/** A chip's state: the pending call lights it as hit or sunk; a type with nothing afloat is gone. */
function chipState(
  seat: BattleshipDartsSeatState,
  ship: BattleshipShipKey,
  call: Call,
  fleet: Fleet,
): BattleshipShipChip["state"] {
  if (shipsAfloat(seat, ship, fleet) === 0) return "gone";
  if (call?.ship !== ship) return "open";
  return call.sunk ? "sunk" : "hit";
}

/** The fleet caption: what the next dart records. */
function caption(
  state: BattleshipDartsState,
  call: Call,
  fleet: Fleet,
): string {
  if (state.status === "COMPLETE") return "Fleet sunk";
  if (call === null) return "Miss · tap a ship for a hit";
  return `${call.sunk ? "Hit and sunk" : "Hit"} · ${labelOf(fleet, call.ship)}`;
}

/** `battleshipDartsPlay`'s readouts; each reads its instance through `this`. */
const battleshipDartsPlayReadouts = {
  /** The declaration for the next dart; null records a miss. */
  call: null as Call,

  /** Steps a ship's chip: a first tap calls a hit, a second a sink, a third clears it. */
  tapShip(this: BattleshipDartsPlayContext, ship: BattleshipShipKey): void {
    const state = this.state();
    if (!state) return;
    const seat = state.seats[state.thrower];
    if (shipsAfloat(seat, ship, fleetOf(this)) === 0) return;
    if (this.call?.ship !== ship) this.call = { ship, sunk: false };
    else this.call = this.call.sunk ? null : { ship, sunk: true };
  },

  /** Records a dart with the defender's declaration; a dart off the grid is a miss whatever is called. */
  async commitDart(
    this: BattleshipDartsPlayContext,
    observation: DartObservation,
  ): Promise<void> {
    const call = onTheGrid(observation) ? this.call : null;
    this.call = null;
    await playCommitDart(this, {
      ...observation,
      declaredResultKey: call
        ? `${call.sunk ? "SUNK" : "HIT"}_${call.ship}`
        : "MISS",
    });
  },

  /** Final standings, the winner first; empty before results. */
  standings: storedStandings(battleshipDartsStandings),

  state: storeFoldedState(foldBattleshipDartsState),

  /** Each seat's ships sunk and hit rate. */
  ...seatLabelReadouts<
    BattleshipDartsPlayContext,
    BattleshipDartsSeatState,
    "sunk" | "rate"
  >({
    sunk: (seat) => String(seat.sunk),
    rate: (seat) => hitRateLabel(seat),
  }),

  /** Play-header subtitle: the race to the whole fleet, or the final ships sunk; blank before the state folds. */
  subtitle(this: BattleshipDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    if (state.status !== "COMPLETE")
      return `First to sink ${shipsIn(fleetOf(this))}`;
    return `Final · ${state.seats.map((seat) => seat.sunk).join("–")}`;
  },

  /** The fleet eyebrow: ships still afloat in the fleet the thrower attacks. */
  fleetLabel(this: BattleshipDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    const afloat = shipsIn(fleetOf(this)) - state.seats[state.thrower].sunk;
    return afloat === 1 ? "1 ship afloat" : `${afloat} ships afloat`;
  },

  /** The five ship chips, carrier to submarine, with how many the fleet holds and how many are afloat; a type it lacks reads as gone. */
  shipChips(this: BattleshipDartsPlayContext): BattleshipShipChip[] {
    const state = this.state();
    if (!state) return [];
    const seat = state.seats[state.thrower];
    const fleet = fleetOf(this);
    return battleshipFleetOf({}).map(({ ship, label }) => ({
      ship,
      label,
      count: fleet.find((each) => each.ship === ship)?.count ?? 0,
      afloat: shipsAfloat(seat, ship, fleet),
      state: chipState(seat, ship, this.call, fleet),
    }));
  },

  /** The caption under the chips. */
  fleetCaption(this: BattleshipDartsPlayContext): string {
    const state = this.state();
    return state ? caption(state, this.call, fleetOf(this)) : "";
  },

  /** The visit's darts: a declared hit or sink shows as a hit, anything else as a miss. */
  previewSegments(this: BattleshipDartsPlayContext): GamePreviewSegment[] {
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) =>
        onTheGrid(dart) && readDeclaration(dart.declaredResultKey)
          ? "hit"
          : "miss",
    );
  },
};

/** Battleship Darts play page. */
export function battleshipDartsPlay() {
  return seatRaceBoardPlay(
    {
      gameTypeKey: "BATTLESHIP_DARTS",
      rulesetVersionKey: "BATTLESHIP_DARTS_V1",
      settingsVersionKey: "BATTLESHIP_DARTS_V2",
      isEngine: (engine): engine is BattleshipDartsEngine =>
        engine instanceof BattleshipDartsEngine,
      seatResult: battleshipDartsSeatResult,
    },
    battleshipDartsPlayReadouts,
  );
}
