import type { GameStepAdapter } from "./interfaces";

/**
 * Every game a routine can run as a step, keyed by adapter key and collected
 * from `../games/*.game-step.ts`: adding a game is adding a file. The server
 * collects its own half (`services/routines/game-step.ts`), which client code
 * may not import; `game-step.registry.test.ts` keeps the two and the play
 * page's panels equal.
 */
export const GAME_STEP_ADAPTERS: Record<string, GameStepAdapter> =
  Object.fromEntries(
    Object.values(
      import.meta.glob<GameStepAdapter>("../games/*.game-step.ts", {
        eager: true,
        import: "default",
      }),
    ).map((adapter) => [adapter.key, adapter]),
  );
