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
  BATTLESHIP_FLEET,
  BATTLESHIP_SHIPS,
  BattleshipDartsEngine,
  foldBattleshipDartsState,
  onTheGrid,
  readDeclaration,
  shipsAfloat,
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

const labelOf = (ship: BattleshipShipKey) =>
  BATTLESHIP_FLEET.find((each) => each.ship === ship)!.label;

/** A chip's state: the pending call lights it as hit or sunk; a type with nothing afloat is gone. */
function chipState(
  seat: BattleshipDartsSeatState,
  ship: BattleshipShipKey,
  call: Call,
): BattleshipShipChip["state"] {
  if (shipsAfloat(seat, ship) === 0) return "gone";
  if (call?.ship !== ship) return "open";
  return call.sunk ? "sunk" : "hit";
}

/** The fleet caption: what the next dart records. */
function caption(state: BattleshipDartsState, call: Call): string {
  if (state.status === "COMPLETE") return "Fleet sunk";
  if (call === null) return "Miss · tap a ship for a hit";
  return `${call.sunk ? "Hit and sunk" : "Hit"} · ${labelOf(call.ship)}`;
}

/** `battleshipDartsPlay`'s readouts; each reads its instance through `this`. */
const battleshipDartsPlayReadouts = {
  /** The declaration for the next dart; null records a miss. */
  call: null as Call,

  /** Steps a ship's chip: a first tap calls a hit, a second a sink, a third clears it. */
  tapShip(this: BattleshipDartsPlayContext, ship: BattleshipShipKey): void {
    const state = this.state();
    if (!state || shipsAfloat(state.seats[state.thrower], ship) === 0) return;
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

  /** Play-header subtitle: the race to eight, or the final ships sunk; blank before the state folds. */
  subtitle(this: BattleshipDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    if (state.status !== "COMPLETE") return `First to sink ${BATTLESHIP_SHIPS}`;
    return `Final · ${state.seats.map((seat) => seat.sunk).join("–")}`;
  },

  /** The fleet eyebrow: ships still afloat in the fleet the thrower attacks. */
  fleetLabel(this: BattleshipDartsPlayContext): string {
    const state = this.state();
    if (!state) return "";
    const afloat = BATTLESHIP_SHIPS - state.seats[state.thrower].sunk;
    return afloat === 1 ? "1 ship afloat" : `${afloat} ships afloat`;
  },

  /** The five ship chips, carrier to submarine. */
  shipChips(this: BattleshipDartsPlayContext): BattleshipShipChip[] {
    const state = this.state();
    if (!state) return [];
    const seat = state.seats[state.thrower];
    return BATTLESHIP_FLEET.map(({ ship, label }) => ({
      ship,
      label,
      afloat: shipsAfloat(seat, ship),
      state: chipState(seat, ship, this.call),
    }));
  },

  /** The caption under the chips. */
  fleetCaption(this: BattleshipDartsPlayContext): string {
    const state = this.state();
    return state ? caption(state, this.call) : "";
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
      isEngine: (engine): engine is BattleshipDartsEngine =>
        engine instanceof BattleshipDartsEngine,
      seatResult: battleshipDartsSeatResult,
    },
    battleshipDartsPlayReadouts,
  );
}
