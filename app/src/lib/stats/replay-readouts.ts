import { presenterSessionLine } from "@lib/stats/replay-turn-view";
import { loadErrorMessage } from "@lib/stats/replay-load-error";
import { presenterOf } from "@lib/stats/replay-presenters";
import { seatFiguresOf } from "@lib/stats/replay-seat-figures";
import { formatShortDate } from "@lib/stats/sections/score-trend-window";
import { stepTitle } from "@lib/training/routines/adapters/step-header-label";
import { seatNameIn } from "@lib/stats/replay-headings";
import type {
  ReplaySessionReadouts,
  ReplayPresenter,
  ReplayReadouts,
  ReplaySeatSummary,
  ReplaySessionLine,
  ReplayState,
} from "@lib/types";

/** What the replay page shows for the whole session. */
export const replayReadouts: ReplaySessionReadouts &
  ThisType<ReplayState & ReplayReadouts> = {
  /** The session's start date and length, e.g. `6 oct. '26 · 14 min`, in time zone `tz`. */
  caption(tz: string): string {
    const header = this.header;
    if (header === null) return "";
    return `${formatShortDate(header.startedAt, tz)} · ${Math.round(header.durationSeconds / 60)} min`;
  },

  get presenter(): ReplayPresenter | null {
    return this.header === null ? null : presenterOf(this.header);
  },

  /**
   * A step replay's title: its adapter's `headerLabel`, capitalized; the
   * raw exercise type when no adapter matches. Resolved here, not in the
   * prerendered page's frontmatter, because the adapter registry imports
   * the play controllers, whose auth client draws a random id at module
   * scope — which the Workers prerenderer rejects.
   */
  get exerciseTitle(): string | null {
    const header = this.header;
    if (header === null) return null;
    return stepTitle(header);
  },

  /** Whether the page can show derived values: the fold ran and the game has a presenter. */
  get derivedAvailable(): boolean {
    return this.fold?.ok === true && this.presenter !== null;
  },

  get errorMessage(): string {
    return loadErrorMessage(this.error);
  },

  participantName(participantId: string): string {
    return seatNameIn(this.header, participantId);
  },

  /** Each seat's figures over the loaded turns, in first-turn order. */
  get seatSummaries(): ReplaySeatSummary[] {
    return seatFiguresOf(this.turns).map((figures) => ({
      ...figures,
      seat: this.participantName(figures.participantId),
    }));
  },

  /**
   * The presenter's session line, only once every page is loaded -- it
   * reads the last loaded turn -- and only when derived values are
   * available.
   */
  get sessionLine(): ReplaySessionLine | null {
    return this.nextCursor === null
      ? presenterSessionLine(this.fold, this.presenter)
      : null;
  },
};
