import type { z } from "zod";
import type { ServiceResult } from "@services/types";
import { ERROR_HTTP } from "./errors";

export type ErrorCode = keyof typeof ERROR_HTTP;

/** One email as Cloudflare Email Service's `send()` takes it, as far as this app uses it. */
type OutgoingEmail = {
  from: { email: string; name: string };
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
  attachments?: {
    content: string;
    filename: string;
    type: string;
    disposition: "attachment";
  }[];
};

/** Everything a bug report needs from the Worker environment. */
export type BugReportMail = {
  email: { send(message: OutgoingEmail): Promise<unknown> };
  limiter: { limit(options: { key: string }): Promise<{ success: boolean }> };
  from: string;
  to: string;
};

/** A request body schema: any input, parsed to `T`. */
type BodySchema<T> = z.ZodType<T, unknown>;

/** The services behind a player-owned collection route (`GET` list, `POST` create). */
export type CollectionRouteSpec<C> = {
  list: (playerId: string) => Promise<ServiceResult<unknown>>;
  create: (playerId: string, body: C) => Promise<ServiceResult<unknown>>;
  createSchema: BodySchema<C>;
};

/** The services behind a player-owned item route, keyed by the path param `param`. */
export type ItemRouteSpec<U> = {
  param: string;
  get: (playerId: string, id: string) => Promise<ServiceResult<unknown>>;
  replace: (
    playerId: string,
    id: string,
    body: U,
  ) => Promise<ServiceResult<unknown>>;
  remove: (playerId: string, id: string) => Promise<ServiceResult<unknown>>;
  updateSchema: BodySchema<U>;
};

/**
 * One API request's Neon HTTP calls: how many, their summed duration
 * (`dbMs`, overlapping calls counted twice) and the time at least one was in
 * flight (`dbWallMs`), both in ms. On Workers the clock only moves on I/O, so
 * neither includes CPU time.
 */
export type RequestMetrics = {
  dbCalls: number;
  dbMs: number;
  dbWallMs: number;
};
