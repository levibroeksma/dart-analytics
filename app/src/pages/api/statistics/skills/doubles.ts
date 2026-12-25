import { z } from "zod";
import { statisticsRoute } from "@server/statistics-route";
import { getDoublesProgress } from "@services/statistics.service";

/** The owner's doubles across every routine (`00-Overview.md` §6); takes no query. */
export const GET = statisticsRoute({
  schema: z.object({}).strict(),
  pick: (url) => Object.fromEntries(url.searchParams),
  run: ({ playerId }) => getDoublesProgress(playerId),
});
