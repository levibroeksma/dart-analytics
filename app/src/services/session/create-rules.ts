import { getDb } from "@db/client";
import { supportsMode } from "@lib/game/rulesets/capabilities";
import {
  findConfigurationTemplate,
  findGameTypeAndRuleset,
} from "@repositories/session.repository";
import { getRulesetValidator } from "@services/rulesets/registry";
import {
  rejectSeatRequest,
  rejectTimedSeats,
} from "@services/session-seats.service";
import { validationFailed } from "@services/session/validation-failed";
import type { RulesetVersionKey } from "@lib/types";
import type { CreateSessionRequestInput } from "@routes/types";
import type { ServiceResult } from "@services/types";

/**
 * Resolves session configuration from a template ref or inline payload and
 * validates it against the ruleset.
 */
export async function resolveSessionConfiguration(
  db: ReturnType<typeof getDb>,
  input: CreateSessionRequestInput,
  gameTypeId: string,
  playerId: string,
  validator: NonNullable<ReturnType<typeof getRulesetValidator>>,
): Promise<ServiceResult<{ config: Record<string, unknown> }>> {
  let rawConfig: unknown;
  if (input.config.source === "template") {
    const template = await findConfigurationTemplate(
      db,
      input.config.templateRef,
      gameTypeId,
      playerId,
    );
    if (!template)
      return {
        ok: false,
        code: "VALIDATION_FAILED",
        details: { reason: "unknown templateRef" },
      };
    rawConfig = {
      ...(template.configuration as Record<string, unknown>),
      ...(input.config.overrides ?? {}),
    };
  } else {
    rawConfig = input.config.config;
  }

  const validated = validator.validateConfig({
    config: rawConfig,
    captureModeKey: input.captureModeKey,
    inputModeKey: input.inputModeKey,
  });
  if (!validated.valid) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: { issues: validated.issues },
    };
  }

  const seatRejection = rejectTimedSeats(
    input.rulesetVersionKey,
    validated.config,
    input.participants,
  );
  if (seatRejection) return validationFailed(seatRejection);

  return { ok: true, data: { config: validated.config } };
}

/**
 * Resolves the game type, ruleset and validator a create request names and
 * checks its mode pair and seats, reporting the first failure.
 */
export async function resolveCreateSessionRuleset(
  db: ReturnType<typeof getDb>,
  input: CreateSessionRequestInput,
) {
  const gameTypeRuleset = await findGameTypeAndRuleset(
    db,
    input.gameTypeKey,
    input.rulesetVersionKey,
  );
  if (!gameTypeRuleset) {
    return validationFailed(
      "unknown gameTypeKey/rulesetVersionKey combination",
    );
  }

  const validator = getRulesetValidator(input.rulesetVersionKey);
  if (!validator) {
    return validationFailed("no validator registered for rulesetVersionKey");
  }

  if (
    !supportsMode(
      input.rulesetVersionKey as RulesetVersionKey,
      input.captureModeKey,
      input.inputModeKey,
    )
  ) {
    return validationFailed(
      `${input.rulesetVersionKey} does not declare captureModeKey ${input.captureModeKey} + inputModeKey ${input.inputModeKey}`,
    );
  }

  const seatRejection = rejectSeatRequest(
    input.participants,
    input.rulesetVersionKey,
  );
  if (seatRejection) return validationFailed(seatRejection);

  return { ok: true as const, data: { gameTypeRuleset, validator } };
}
