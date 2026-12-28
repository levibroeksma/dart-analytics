import { checkoutPathFor } from "@modules/game/checkout-path.module";
import { NOT_POSSIBLE } from "./checkout-trivia-evaluation";
import { addDays, daysUntil, stateOf } from "./checkout-progress";
import { TRIVIA_TARGETS } from "./checkout-trivia-pool";
import type {
  CheckoutDueCard,
  CheckoutProgressMap,
  CheckoutState,
} from "./types";

const NEW_PER_DAY = 10;
const PRACTICE_COUNT = 10;
/** What one review question takes, for the line that says how long a review lasts. */
const SECONDS_PER_QUESTION = 7.5;

/** The states in the order they are listed, with the colour class of each. */
export const CHECKOUT_STATES: {
  state: CheckoutState;
  label: string;
  dot: string;
}[] = [
  { state: "KNOWN", label: "Known", dot: "bg-accent" },
  { state: "LEARNING", label: "Learning", dot: "bg-accent/35" },
  { state: "WEAK", label: "Weak", dot: "bg-caution" },
  { state: "NEW", label: "New", dot: "bg-white/12" },
];

type ReviewQueue = { weak: number[]; due: number[]; fresh: number[] };

/** Asked targets in the order they come back, the smallest gap first within a day. */
function askedTargets(progress: CheckoutProgressMap): number[] {
  return TRIVIA_TARGETS.filter((target) => progress[target]).sort(
    (a, b) =>
      progress[a].due.localeCompare(progress[b].due) ||
      progress[a].gap - progress[b].gap,
  );
}

function newLeftToday(progress: CheckoutProgressMap, today: string): number {
  const asked = Object.values(progress).filter(({ first }) => first === today);
  return Math.max(0, NEW_PER_DAY - asked.length);
}

/** Today's review: missed last time, back again, and at most ten a day never asked, lowest first. */
export function reviewQueue(
  progress: CheckoutProgressMap,
  today: string,
): ReviewQueue {
  const back = askedTargets(progress).filter(
    (target) => progress[target].due <= today,
  );
  return {
    weak: back.filter((target) => progress[target].missed),
    due: back.filter((target) => !progress[target].missed),
    fresh: TRIVIA_TARGETS.filter((target) => !progress[target]).slice(
      0,
      newLeftToday(progress, today),
    ),
  };
}

function weakTargets(progress: CheckoutProgressMap): number[] {
  return askedTargets(progress).filter((target) => progress[target].missed);
}

/** What Start asks: today's review; with nothing left, the weak ones, or else the ten with the smallest gap. */
export function reviewTargets(
  progress: CheckoutProgressMap,
  today: string,
): number[] {
  const { weak, due, fresh } = reviewQueue(progress, today);
  const queue = [...weak, ...due, ...fresh];
  if (queue.length) return queue;
  const missed = weakTargets(progress);
  if (missed.length) return missed;
  return askedTargets(progress)
    .sort((a, b) => progress[a].gap - progress[b].gap)
    .slice(0, PRACTICE_COUNT);
}

const counted = (count: number, one: string, more = `${one}s`) =>
  `${count} ${count === 1 ? one : more}`;

function doneCard(
  progress: CheckoutProgressMap,
  today: string,
): CheckoutDueCard {
  const { weak, due, fresh } = reviewQueue(progress, addDays(today, 1));
  const tomorrow = weak.length + due.length + fresh.length;
  const next = askedTargets(progress)[0];
  return {
    count: 0,
    title: "Done for today",
    line: tomorrow
      ? `${counted(tomorrow, "checkout is", "checkouts are")} waiting for tomorrow.`
      : `The next checkout comes back in ${counted(daysUntil(today, progress[next].due), "day")}.`,
    button: weakTargets(progress).length
      ? "Practise the weak ones"
      : "Practise ten more",
  };
}

const FIRST_CARD: CheckoutDueCard = {
  count: NEW_PER_DAY,
  title: "First ten",
  line: "New checkouts come in ten a day. After thirteen days you have seen them all.",
  button: "Start",
};

/** The overview's card: what waits today. */
export function dueCard(
  progress: CheckoutProgressMap,
  today: string,
): CheckoutDueCard {
  if (!Object.keys(progress).length) return FIRST_CARD;
  const { weak, due, fresh } = reviewQueue(progress, today);
  const count = weak.length + due.length + fresh.length;
  if (!count) return doneCard(progress, today);
  const parts = [
    weak.length && `${weak.length} weak`,
    due.length && `${due.length} due again`,
    fresh.length && `${fresh.length} new`,
  ].filter((part) => typeof part === "string");
  const minutes = Math.max(1, Math.round((count * SECONDS_PER_QUESTION) / 60));
  return {
    count,
    title: count === 1 ? "Checkout to review" : "Checkouts to review",
    line: `${new Intl.ListFormat("en-GB").format(parts)}. About ${counted(minutes, "minute")}.`,
    button: "Start review",
  };
}

/** When a target comes back, seen from `today`. */
export function backLabel(days: number): string {
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

/** The map's detail line for `target`: its route and when it is asked. */
export function targetDetail(
  progress: CheckoutProgressMap,
  target: number,
  today: string,
): { target: number; route: string; note: string } {
  const route = checkoutPathFor(target)?.join(" ") ?? NOT_POSSIBLE;
  return { target, route, note: targetNote(progress, target, today) };
}

function targetNote(
  progress: CheckoutProgressMap,
  target: number,
  today: string,
): string {
  const entry = progress[target];
  if (!entry) return "Not asked yet";
  const days = daysUntil(today, entry.due);
  if (days > 0) return `Back ${backLabel(days)}`;
  if (!entry.missed) return "Back today";
  return days === 0 ? "Missed yesterday" : `Missed ${1 - days} days ago`;
}

/** How many of the 130 targets stand in each state. */
export function stateCounts(
  progress: CheckoutProgressMap,
): Record<CheckoutState, number> {
  const counts = { KNOWN: 0, LEARNING: 0, WEAK: 0, NEW: 0 };
  for (const target of TRIVIA_TARGETS) counts[stateOf(progress[target])] += 1;
  return counts;
}
