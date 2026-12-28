import type { DartScope, SessionScope } from "@modules/types";
import type { SectionContext } from "@services/types";

/** The shared dart scope every dart-level game reader filters by, taken off a resolved `SectionContext` — narrowed by `routineStep` the same way `sectionScope` is, so a GAME step's own darts read the same way a standalone game's do. */
export function dartScope(ctx: SectionContext): DartScope {
  return {
    playerId: ctx.playerId,
    gameTypeKey: ctx.gameTypeKey,
    from: ctx.from,
    to: ctx.to,
    statuses: ctx.statuses,
    context: ctx.context,
    routineStep: ctx.routineStep,
    variation: ctx.variation,
  };
}

/** The shared session scope every phase-3 reader filters by, taken off a resolved `SectionContext`; narrowed by `routineStep` the same way `dartScope` is. */
export function sectionScope(ctx: SectionContext): SessionScope {
  return {
    playerId: ctx.playerId,
    gameTypeKey: ctx.gameTypeKey,
    from: ctx.from,
    to: ctx.to,
    statuses: ctx.statuses,
    context: ctx.context,
    routineStep: ctx.routineStep,
    variation: ctx.variation,
  };
}
