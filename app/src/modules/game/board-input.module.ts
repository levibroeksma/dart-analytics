import {
  BOARD_RADII_MM,
  classify,
} from "@lib/game/board/board-geometry.module";
import type {
  BoardCoordinate,
  BoardInputController,
  BoardInputOptions,
  BoardPointer,
  ScreenToBoard,
  Handedness,
  MagnifierPlacement,
  MagnifierSide,
} from "./types";

const BOARD_HALF_MM = BOARD_RADII_MM.surroundOuter;

const DEFAULT_PX_PER_MM = 1;

/**
 * Pixels per board millimetre at the SVG's current displayed size. The board's
 * viewBox is a square of `2 * BOARD_HALF_MM` millimetres, so its box on screen
 * gives the scale. The board is `w-full`, so it changes with viewport width
 * and must be re-read rather than assumed constant.
 *
 * Reads the box, not `getScreenCTM()`: Safari leaves CSS transforms out of that
 * matrix (WebKit bug 209220), and a play page in landscape scales the board.
 *
 * Falls back to 1 (no scaling) when the element has no box, which happens if a
 * page teardown races the read.
 */
export function boardPxPerMm(svg: SVGSVGElement): number {
  const { width } = svg.getBoundingClientRect();
  return width > 0 ? width / (BOARD_HALF_MM * 2) : DEFAULT_PX_PER_MM;
}

/**
 * Builds a converter from viewport pixels to board millimetres for one SVG
 * element, from its box on screen (see `boardPxPerMm`), so the conversion stays
 * correct when the board is resized, scrolled or scaled.
 *
 * Returns null for a pointer when the element is detached and has no box,
 * which happens if a page teardown races a pointer event.
 */
export function screenToBoard(svg: SVGSVGElement): ScreenToBoard {
  return (pointer) => {
    const { left, top, width } = svg.getBoundingClientRect();
    if (width <= 0) return null;

    const pxPerMm = boardPxPerMm(svg);
    return {
      x: (pointer.clientX - left) / pxPerMm - BOARD_HALF_MM,
      y: (pointer.clientY - top) / pxPerMm - BOARD_HALF_MM,
    };
  };
}

export const MAGNIFIER_GAP = 16;

/**
 * Picks which side of the pointer the magnifier sits on, for the pointer
 * position a gesture STARTS at. Handedness picks the preferred side on the X
 * axis; it flips to the opposite side only if the preferred side would
 * overflow the viewport at this starting position. The Y axis prefers above
 * the pointer, dropping below only when there is no room above. This is a
 * one-shot decision — see `boardInput`'s `track`, which calls it once per
 * gesture (on press) and reuses the result for every following `move`, so
 * the magnifier never swaps sides mid-drag.
 */
function resolveMagnifierSide(
  pointer: BoardPointer,
  viewport: { width: number; height: number },
  handedness: Handedness,
  size: number,
): MagnifierSide {
  const reach = size / 2 + MAGNIFIER_GAP;
  const half = size / 2;

  let x: "left" | "right" = handedness === "RIGHT" ? "left" : "right";
  const offsetXFor = (side: "left" | "right") =>
    side === "left" ? -reach : reach;
  if (pointer.clientX + offsetXFor(x) - half < 0) {
    x = "right";
  } else if (pointer.clientX + offsetXFor(x) + half > viewport.width) {
    x = "left";
  }

  let y: "above" | "below" = "above";
  if (pointer.clientY - reach - half < 0) {
    y = "below";
  }

  return { x, y };
}

/**
 * Positions the magnifier `size` MAGNIFIER_GAP-clear of the pointer on the
 * given, already-decided `side`, then clamps each axis independently so the
 * magnifier's box stays within the viewport for the CURRENT pointer
 * position. When the viewport is narrower (X) or shorter (Y) than the
 * magnifier itself, the clamp pins the box to the viewport's near edge (left
 * on X, top on Y) instead of leaving it hanging outside the viewport.
 *
 * Unlike `resolveMagnifierSide`, this never changes which side the magnifier
 * is on — it only slides the box along with the pointer — so it is safe to
 * call on every `move` of a gesture without the magnifier jumping sides.
 */
function clampMagnifierPlacement(
  pointer: BoardPointer,
  viewport: { width: number; height: number },
  side: MagnifierSide,
  size: number,
): MagnifierPlacement {
  const reach = size / 2 + MAGNIFIER_GAP;
  const half = size / 2;

  let offsetX = side.x === "left" ? -reach : reach;
  const minOffsetX = half - pointer.clientX;
  const maxOffsetX = viewport.width - pointer.clientX - half;
  offsetX = Math.max(minOffsetX, Math.min(maxOffsetX, offsetX));

  let offsetY = side.y === "above" ? -reach : reach;
  const minOffsetY = half - pointer.clientY;
  const maxOffsetY = viewport.height - pointer.clientY - half;
  offsetY = Math.max(minOffsetY, Math.min(maxOffsetY, offsetY));

  return { offsetX, offsetY };
}

/**
 * Places the magnifier away from the throwing hand and clear of the viewport
 * edges, for a single pointer position. A thin wrapper over
 * `resolveMagnifierSide` + `clampMagnifierPlacement`, kept for callers that
 * only ever place the magnifier once (e.g. tests) — a live gesture must call
 * the two steps separately so the side is resolved once and clamped on every
 * move, rather than re-resolved every move (see `boardInput`).
 */
export function magnifierPlacement(
  pointer: BoardPointer,
  viewport: { width: number; height: number },
  handedness: Handedness,
  size: number,
): MagnifierPlacement {
  const side = resolveMagnifierSide(pointer, viewport, handedness, size);
  return clampMagnifierPlacement(pointer, viewport, side, size);
}

const DEFAULT_MAGNIFIER_SIZE = 120;

/** One press in flight: where it is, where its magnifier sits, and whether it is live. */
type PressState = {
  point: BoardCoordinate | null;
  placement: MagnifierPlacement | null;
  side: MagnifierSide | null;
  active: boolean;
  readonly magnifierSize: number;
  readonly handedness: NonNullable<BoardInputOptions["handedness"]>;
};

/** Moves the press to the pointer; false when the pointer has no board point. The magnifier side is chosen once per press. */
function trackPress(
  state: PressState,
  options: BoardInputOptions,
  pointer: BoardPointer,
): boolean {
  const board = options.toBoard(pointer);
  if (!board) return false;

  state.point = board;
  const viewport = options.viewport ?? { width: 0, height: 0 };
  if (!state.side) {
    state.side = resolveMagnifierSide(
      pointer,
      viewport,
      state.handedness,
      state.magnifierSize,
    );
  }
  state.placement = clampMagnifierPlacement(
    pointer,
    viewport,
    state.side,
    state.magnifierSize,
  );
  return true;
}

/** Ends the press: inert, nothing to preview. */
function resetPress(state: PressState): void {
  state.active = false;
  state.point = null;
  state.placement = null;
  state.side = null;
}

/** Ends the press and commits the dart at its last point; a press with no point commits nothing. */
function releasePress(state: PressState, options: BoardInputOptions): void {
  if (!state.active || !state.point) {
    resetPress(state);
    return;
  }

  const hit = classify(state.point.x, state.point.y);
  const committed = state.point;
  resetPress(state);

  options.onCommit({
    hitTargetNumber: hit.targetNumber,
    hitZoneKey: hit.zoneKey,
    locationX: committed.x,
    locationY: committed.y,
  });
}

/**
 * The press-drag-release cycle over the board.
 *
 * Nothing commits until release, because the treble ring is 10 mm tall and a
 * fingertip covers far more than that: the player needs to see what is under
 * the crosshair, adjust, and only then let go. A press that never moves still
 * commits at its own position, so a confident tap costs one gesture.
 *
 * A press only becomes active once `options.toBoard` yields a point. If the
 * SVG is detached (a page teardown racing the pointer event), the transform
 * returns null and the controller stays inert — `active` false, nothing to
 * preview, nothing for a following `release()` to commit. It must never
 * report a live press it cannot honour.
 */
export function boardInput(options: BoardInputOptions): BoardInputController {
  const state: PressState = {
    point: null,
    placement: null,
    side: null,
    active: false,
    magnifierSize: options.magnifierSize ?? DEFAULT_MAGNIFIER_SIZE,
    handedness: options.handedness ?? "RIGHT",
  };

  return {
    get active() {
      return state.active;
    },
    get preview() {
      return state.point ? classify(state.point.x, state.point.y) : null;
    },
    get point() {
      return state.point;
    },
    get placement() {
      return state.placement;
    },
    get magnifierSize() {
      return state.magnifierSize;
    },
    get pxPerMm() {
      return options.pxPerMm ? options.pxPerMm() : DEFAULT_PX_PER_MM;
    },

    press(pointer) {
      state.active = trackPress(state, options, pointer);
    },

    move(pointer) {
      if (!state.active) return;
      trackPress(state, options, pointer);
    },

    release() {
      releasePress(state, options);
    },

    cancel() {
      resetPress(state);
    },

    commitUnseen() {
      resetPress(state);
      options.onCommit({
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        locationX: null,
        locationY: null,
      });
    },
  };
}
