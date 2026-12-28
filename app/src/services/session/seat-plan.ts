import { DEFAULT_BOT_LEVEL } from "@lib/game/rulesets/capabilities";
import { generateBotSeed, generateId } from "@lib/id";
import type { CreateSessionRequestInput } from "@routes/types";
import type { SeatPlan } from "@services/types";

/**
 * The participant rows this session will own, in seat order. An omitted
 * `participants` field produces exactly one PLAYER seat — today's behaviour,
 * which is what keeps D61's "additive participants[]" promise literal and
 * leaves every un-wired engine working untouched.
 *
 * The PLAYER seat's display name is always the player's own row, and the
 * DARTBOT seat's is always the literal `"DartBot"` — never the request's:
 * migration `0005`'s CHECKs require exactly that for both. A DARTBOT seat
 * mints its own `seed` (`generateBotSeed`) and defaults its `level` to
 * `DEFAULT_BOT_LEVEL` when the request omits one.
 */
export function buildSeatPlan(
  input: CreateSessionRequestInput,
  playerId: string,
  lookups: {
    playerParticipantTypeId: number;
    guestParticipantTypeId: number;
    dartbotParticipantTypeId: number;
    displayName: string;
  },
): SeatPlan[] {
  const requested = input.participants ?? [
    { participantTypeKey: "PLAYER" as const, sideKey: "A" },
  ];

  return requested.map((participant, index) => {
    const sideKey = participant.sideKey || String.fromCharCode(65 + index);
    const participantId = generateId();

    if (participant.participantTypeKey === "PLAYER") {
      return {
        participantId,
        participantTypeId: lookups.playerParticipantTypeId,
        playerId,
        displayName: lookups.displayName,
        sideKey,
      };
    }

    if (participant.participantTypeKey === "DARTBOT") {
      return {
        participantId,
        participantTypeId: lookups.dartbotParticipantTypeId,
        playerId: null,
        displayName: "DartBot",
        sideKey,
        dartbot: {
          level: participant.level ?? DEFAULT_BOT_LEVEL,
          seed: generateBotSeed(),
          levelSource: "MANUAL" as const,
        },
      };
    }

    return {
      participantId,
      participantTypeId: lookups.guestParticipantTypeId,
      playerId: null,
      displayName: (participant.displayName ?? "").trim(),
      sideKey,
    };
  });
}
