import { TimeZoneQuery } from "@routes/types";
import { getCheckoutReview } from "@services/checkout-answer.service";
import { statisticsRoute } from "@server/statistics-route";

/** Where each checkout the caller was asked stands, and the day it comes back. */
export const GET = statisticsRoute({
  schema: TimeZoneQuery,
  run: ({ playerId }, { tz }) => getCheckoutReview(playerId, tz, new Date()),
});
