// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
vi.mock("@client/api/routines", () => ({
  listExerciseTemplates: vi.fn(),
  getRoutine: vi.fn(),
  createRoutine: vi.fn(),
  updateRoutine: vi.fn(),
}));
vi.mock("@client/api/catalog", () => ({
  fetchCatalogTags: vi.fn(),
}));
import * as api from "@client/api/routines";
import { fetchCatalogTags } from "@client/api/catalog";
import { SessionApiError } from "@client/api/sessions";
import * as builderModule from "@lib/training/routines/routine-builder.data";
import { routineBuilder } from "@lib/training/routines/routine-builder.data";
import type { RoutineBuilderContext } from "@lib/types";
import { shapeOf, sharedStateKeys } from "../../../support/factory-shape";

const CATALOG = [
  {
    exerciseTemplateId: "et-w",
    name: "Warm-Up",
    description: "d",
    exerciseTypeKey: "WARM_UP",
    gameTypeKey: null,
    gameRulesetVersionKey: null,
    exerciseTypeName: "Warm-Up",
    gameTypeName: null,
    difficultyLevel: null,
    exerciseTypeDescription: null,
    gameTypeDescription: null,
  },
  {
    exerciseTemplateId: "et-f",
    name: "Finishing",
    description: "d",
    exerciseTypeKey: "GAME",
    gameTypeKey: "TUOD",
    gameRulesetVersionKey: "TUOD_V1",
    exerciseTypeName: "Game",
    gameTypeName: "Tour of the Doubles",
    difficultyLevel: 3,
    exerciseTypeDescription: null,
    gameTypeDescription: null,
  },
];
const ROUTINE = {
  routineId: "o",
  routineName: "Mine",
  description: "desc",
  isSystemTemplate: false,
  steps: [
    {
      sequenceNumber: 1,
      exerciseTemplateId: "et-w",
      exerciseName: "Warm-Up",
      exerciseDescription: "d",
      exerciseTypeKey: "WARM_UP",
      gameTypeKey: null,
      gameRulesetVersionKey: null,
      durationValue: 20,
      durationTypeKey: "MINUTES",
    },
    {
      sequenceNumber: 2,
      exerciseTemplateId: "et-f",
      exerciseName: "Finishing",
      exerciseDescription: "d",
      exerciseTypeKey: "GAME",
      gameTypeKey: "TUOD",
      gameRulesetVersionKey: "TUOD_V1",
      durationValue: 10,
      durationTypeKey: "MINUTES",
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.listExerciseTemplates).mockResolvedValue(CATALOG);
  vi.mocked(fetchCatalogTags).mockResolvedValue({
    games: {},
    exercises: {},
    cards: {},
  });
});

describe("routineBuilder groups", () => {
  it("exposes the catalog grouped by type, card-name ordered", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    expect(b.groups().map((g) => g.key)).toEqual(["TUOD", "WARM_UP"]);
  });

  it("still loads and groups when the tags fetch fails", async () => {
    vi.mocked(fetchCatalogTags).mockRejectedValue(new Error("down"));
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    expect(b.error).toBe("");
    expect(b.catalogTags).toBeNull();
    expect(b.groups()).toHaveLength(2);
  });

  it("still adds a step from an untagged card when the tags fetch fails", async () => {
    vi.mocked(fetchCatalogTags).mockRejectedValue(new Error("down"));
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    const entry = b.groups()[0].entries[0];
    expect(b.groups()[0].tags).toEqual([]);
    b.addStep(entry);
    expect(b.steps).toHaveLength(1);
    expect(b.steps[0].exerciseTemplateId).toBe(entry.exerciseTemplateId);
  });
});

describe("routineBuilder (create)", () => {
  it("loads the catalog and starts empty and unsavable", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    expect(b.catalog).toEqual(CATALOG);
    expect(b.steps).toEqual([]);
    expect(b.totalMinutes()).toBe(0);
    expect(b.canSave()).toBe(false);
  });

  it("exports only the factory -- the caps reach Alpine as context fields, never as module exports", () => {
    // MAX_BUILDER_STEPS/DEFAULT_STEP_MINUTES are module-local on purpose: the
    // `.astro` templates read `maxSteps` off the reactive context (the module
    // is browser-only and cannot be imported from frontmatter), so an export
    // here has no consumer and fails `npx fallow`'s stale-usage gate.
    expect(Object.keys(builderModule)).toEqual(["routineBuilder"]);
  });

  it("publishes the step-count and minute bounds as reactive context fields", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    expect(b.maxSteps).toBe(12);
    expect(b.stepMinMinutes).toBe(1);
    expect(b.stepMaxMinutes).toBe(60);
    expect(b.maxNameLength).toBe(60);
    expect(b.maxDescriptionLength).toBe(280);
  });

  it("clearServerIssues drops stale server errors", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.serverIssues = ["stale"];
    b.clearServerIssues();
    expect(b.serverIssues).toEqual([]);
  });

  it("adds a step with the 5-minute default and tracks the total", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.addStep(CATALOG[0]);
    expect(b.steps).toEqual([
      {
        key: expect.any(String),
        exerciseTemplateId: "et-w",
        name: "Warm-Up",
        exerciseTypeKey: "WARM_UP",
        durationValue: 5,
      },
    ]);
    b.setMinutes(0, 30);
    expect(b.totalMinutes()).toBe(30);
    b.name = "Mine";
    expect(b.canSave()).toBe(true);
  });

  it("moves and removes steps", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.addStep(CATALOG[0]);
    b.addStep(CATALOG[1]);
    const [first, second] = b.steps.map((s) => s.key);
    b.moveStep(first!, 1);
    expect(b.steps.map((s) => s.exerciseTemplateId)).toEqual(["et-f", "et-w"]);
    b.moveStep(first!, 0);
    expect(b.steps.map((s) => s.exerciseTemplateId)).toEqual(["et-w", "et-f"]);
    b.moveStep(second!, 5);
    expect(b.steps.map((s) => s.exerciseTemplateId)).toEqual(["et-w", "et-f"]);
    b.moveStep("no-such-key", 0);
    expect(b.steps.map((s) => s.exerciseTemplateId)).toEqual(["et-w", "et-f"]);
    b.removeStep(0);
    expect(b.steps.map((s) => s.exerciseTemplateId)).toEqual(["et-f"]);
  });

  it("announces a reorder by step name and 1-based position", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.addStep(CATALOG[0]);
    b.addStep(CATALOG[1]);
    expect(b.moveAnnouncement).toBe("");
    const [first] = b.steps.map((s) => s.key);
    b.moveStep(first!, 1);
    expect(b.moveAnnouncement).toBe(`${CATALOG[0].name}, position 2 of 2`);
  });

  it("nudgeStep moves one place and stops at the ends without announcing", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.addStep(CATALOG[0]);
    b.addStep(CATALOG[1]);
    const [first, second] = b.steps.map((s) => s.key);
    b.nudgeStep(first!, 1);
    expect(b.steps.map((s) => s.key)).toEqual([second, first]);
    b.moveAnnouncement = "";
    b.nudgeStep(first!, 1);
    expect(b.steps.map((s) => s.key)).toEqual([second, first]);
    expect(b.moveAnnouncement).toBe("");
    b.nudgeStep(first!, -1);
    expect(b.steps.map((s) => s.key)).toEqual([first, second]);
    b.nudgeStep("no-such-key", 1);
    expect(b.steps.map((s) => s.key)).toEqual([first, second]);
  });

  it("gives every step a distinct key, so duplicates of one exercise reorder independently", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.addStep(CATALOG[0]);
    b.addStep(CATALOG[0]);
    const keys = b.steps.map((s) => s.key);
    expect(new Set(keys).size).toBe(2);
    b.setMinutes(1, 9);
    b.moveStep(keys[1]!, 0);
    expect(b.steps.map((s) => s.durationValue)).toEqual([9, 5]);
  });

  it("caps at 12 steps and clamps minutes to 1..60", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    for (let i = 0; i < 13; i++) b.addStep(CATALOG[0]);
    expect(b.steps).toHaveLength(12);
    b.setMinutes(0, 0);
    expect(b.steps[0].durationValue).toBe(1);
    b.setMinutes(0, 99);
    expect(b.steps[0].durationValue).toBe(60);
    b.setMinutes(0, 7.9);
    expect(b.steps[0].durationValue).toBe(7);
  });

  it("names the rule when the total is outside 30..60", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.addStep(CATALOG[0]);
    b.setMinutes(0, 10);
    b.name = "Mine";
    expect(b.canSave()).toBe(false);
    expect(b.durationIssues().join(" ")).toContain("minimum is 30");
  });

  it("does not flag a save attempt until save() is called", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    expect(b.attemptedSave).toBe(false);
    b.addStep(CATALOG[0]);
    b.setMinutes(0, 10);
    expect(b.attemptedSave).toBe(false);
  });

  it("flags a save attempt even when canSave() blocks the actual save", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.addStep(CATALOG[0]);
    b.setMinutes(0, 10);
    b.name = "Mine";
    await b.save();
    expect(b.attemptedSave).toBe(true);
    expect(b.canSave()).toBe(false);
    expect(api.createRoutine).not.toHaveBeenCalled();
  });

  it("resetForm clears a prior save attempt", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    await b.save();
    expect(b.attemptedSave).toBe(true);
    await b.resetForm();
    expect(b.attemptedSave).toBe(false);
  });

  it("pre-checks a GAME step's 3..30 minute bound and blocks save outside it", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.addStep(CATALOG[1]);
    b.setMinutes(0, 40);
    b.name = "Mine";
    expect(b.canSave()).toBe(false);
    expect(b.durationIssues().join(" ")).toContain("between 3 and 30 minutes");
  });

  it("POSTs on save and navigates to the new detail page", async () => {
    vi.mocked(api.createRoutine).mockResolvedValue({
      ...ROUTINE,
      routineId: "new",
    });
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.name = "Mine";
    b.description = "";
    b.addStep(CATALOG[0]);
    b.setMinutes(0, 30);
    const nav = vi.fn();
    b.navigate = nav;
    await b.save();
    expect(api.createRoutine).toHaveBeenCalledWith({
      name: "Mine",
      description: null,
      steps: [
        {
          exerciseTemplateId: "et-w",
          durationTypeKey: "MINUTES",
          durationValue: 30,
        },
      ],
    });
    expect(nav).toHaveBeenCalledWith("/training/routines/detail?routine=new");
  });

  it("shows the envelope's issues on VALIDATION_FAILED", async () => {
    vi.mocked(api.createRoutine).mockRejectedValue(
      new SessionApiError("VALIDATION_FAILED", "bad", "r", {
        issues: ["routine is 20 minutes; the minimum is 30"],
      }),
    );
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.name = "Mine";
    b.addStep(CATALOG[0]);
    b.setMinutes(0, 30);
    await b.save();
    expect(b.serverIssues).toEqual([
      "routine is 20 minutes; the minimum is 30",
    ]);
    expect(b.saving).toBe(false);
  });

  it("formats a GAME-bound VALIDATION_FAILED envelope's step/min/max instead of a bare reason", async () => {
    vi.mocked(api.createRoutine).mockRejectedValue(
      new SessionApiError("VALIDATION_FAILED", "bad", "r", {
        reason: "game step minutes out of bounds",
        step: 2,
        min: 3,
        max: 30,
      }),
    );
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.name = "Mine";
    b.addStep(CATALOG[0]);
    b.setMinutes(0, 30);
    await b.save();
    expect(b.serverIssues).toEqual([
      "game step minutes out of bounds (step 2, allowed 3–30 minutes)",
    ]);
  });

  it("a failed save clears on retry instead of permanently disabling Save", async () => {
    vi.mocked(api.createRoutine).mockRejectedValueOnce(
      new Error("network blip"),
    );
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.name = "Mine";
    b.addStep(CATALOG[0]);
    b.setMinutes(0, 30);
    await b.save();
    expect(b.error).toContain("Could not save");
    expect(b.canSave()).toBe(true);

    vi.mocked(api.createRoutine).mockResolvedValue({
      ...ROUTINE,
      routineId: "new",
    });
    const nav = vi.fn();
    b.navigate = nav;
    await b.save();
    expect(b.error).toBe("");
    expect(nav).toHaveBeenCalledWith("/training/routines/detail?routine=new");
  });

  it("clears stale server issues as soon as the user edits a step", async () => {
    vi.mocked(api.createRoutine).mockRejectedValue(
      new SessionApiError("VALIDATION_FAILED", "bad", "r", {
        issues: ["stale"],
      }),
    );
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    b.name = "Mine";
    b.addStep(CATALOG[0]);
    b.setMinutes(0, 30);
    await b.save();
    expect(b.serverIssues).toEqual(["stale"]);
    b.setMinutes(0, 35);
    expect(b.serverIssues).toEqual([]);
  });
});

describe("routineBuilder (edit)", () => {
  beforeEach(() =>
    history.replaceState(null, "", "/training/routines/edit?routine=o"),
  );

  it("loads the routine into state and PUTs on save", async () => {
    vi.mocked(api.getRoutine).mockResolvedValue(ROUTINE);
    vi.mocked(api.updateRoutine).mockResolvedValue(ROUTINE);
    const b: RoutineBuilderContext = routineBuilder("edit");
    await b.init();
    expect(b.name).toBe("Mine");
    expect(b.description).toBe("desc");
    expect(b.steps.map((s) => [s.exerciseTemplateId, s.durationValue])).toEqual(
      [
        ["et-w", 20],
        ["et-f", 10],
      ],
    );
    expect(b.totalMinutes()).toBe(30);
    const nav = vi.fn();
    b.navigate = nav;
    await b.save();
    expect(api.updateRoutine).toHaveBeenCalledWith(
      "o",
      expect.objectContaining({ name: "Mine", description: "desc" }),
    );
    expect(nav).toHaveBeenCalledWith("/training/routines/detail?routine=o");
  });

  it("renders a routine left with no steps", async () => {
    vi.mocked(api.getRoutine).mockResolvedValue({ ...ROUTINE, steps: [] });
    const b: RoutineBuilderContext = routineBuilder("edit");
    await b.init();
    expect(b.error).toBe("");
    expect(() => b.groups()).not.toThrow();
    expect(b.totalMinutes()).toBe(0);
  });

  it("refuses to edit a system routine", async () => {
    vi.mocked(api.getRoutine).mockResolvedValue({
      ...ROUTINE,
      isSystemTemplate: true,
    });
    const b: RoutineBuilderContext = routineBuilder("edit");
    await b.init();
    expect(b.error).toContain("cannot be edited");
    expect(b.canSave()).toBe(false);
  });

  it("reports a routine-specific error, not the catalog error, when loading the existing routine fails", async () => {
    vi.mocked(api.getRoutine).mockRejectedValue(new Error("network"));
    const b: RoutineBuilderContext = routineBuilder("edit");
    await b.init();
    expect(b.error).toBe("Could not load this routine.");
    expect(b.catalog).toEqual(CATALOG);
  });

  it("resetForm clears a create-mode draft without navigating", async () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    const nav = vi.spyOn(b, "navigate");
    b.name = "Draft";
    b.description = "notes";
    b.addStep(CATALOG[0]!);
    b.serverIssues = ["nope"];
    b.error = "boom";

    await b.resetForm();

    expect(b.name).toBe("");
    expect(b.description).toBe("");
    expect(b.steps).toEqual([]);
    expect(b.serverIssues).toEqual([]);
    expect(b.error).toBe("");
    expect(b.catalog).toEqual(CATALOG);
    expect(nav).not.toHaveBeenCalled();
  });

  it("resetForm restores the saved routine in edit mode without navigating", async () => {
    vi.mocked(api.getRoutine).mockResolvedValue(ROUTINE);
    const b: RoutineBuilderContext = routineBuilder("edit");
    await b.init();
    const nav = vi.spyOn(b, "navigate");
    const savedName = b.name;
    const savedSteps = b.steps.map(({ key: _key, ...rest }) => rest);
    b.name = "Edited";
    b.addStep(CATALOG[0]!);

    await b.resetForm();

    expect(b.name).toBe(savedName);
    expect(b.steps.map(({ key: _key, ...rest }) => rest)).toEqual(savedSteps);
    expect(nav).not.toHaveBeenCalled();
  });
});

describe("routineBuilder exercise filter", () => {
  async function loaded(): Promise<RoutineBuilderContext> {
    const b: RoutineBuilderContext = routineBuilder("create");
    await b.init();
    return b;
  }

  it("applies the draft only on applySheet", async () => {
    const b = await loaded();
    expect(b.countLabel()).toBe("2 exercises");
    b.openSheet();
    b.toggleDraftLevel(3);
    expect(b.draftCount()).toBe(1);
    expect(b.shownGroups()).toHaveLength(2);

    b.applySheet();

    expect(b.sheetOpen).toBe(false);
    expect(b.shownGroups().map((g) => g.key)).toEqual(["TUOD"]);
    expect(b.countLabel()).toBe("1 of 2 exercises");
    expect(b.filterCount()).toBe(1);
  });

  it("drops the draft on close and resets only the draft", async () => {
    const b = await loaded();
    b.openSheet();
    b.toggleDraftLevel(3);
    b.closeSheet();
    expect(b.filterCount()).toBe(0);

    b.openSheet();
    b.toggleDraftLevel(3);
    b.applySheet();
    b.openSheet();
    b.resetDraft();
    expect(b.draftCount()).toBe(2);
    expect(b.filterCount()).toBe(1);
  });

  it("reports no matches, and chips and Clear all bring cards back", async () => {
    const b = await loaded();
    expect(b.noMatches()).toBe(false);
    b.openSheet();
    b.toggleDraftRole("BENCHMARK");
    b.toggleDraftSkill("CONTROL");
    b.setDraftOrder("HARDEST");
    b.applySheet();
    expect(b.noMatches()).toBe(true);

    b.removeChip("role:BENCHMARK");
    expect(b.filterChips()).toEqual([
      { key: "skill:CONTROL", label: "Control" },
    ]);
    b.clearFilter();
    expect(b.shownGroups()).toHaveLength(2);
    expect(b.filter.order).toBe("HARDEST");
  });

  it("never touches the steps, and resetForm clears the filter", async () => {
    const b = await loaded();
    b.addStep(CATALOG[0]!);
    b.openSheet();
    b.toggleDraftLevel(3);
    b.applySheet();
    expect(b.steps).toHaveLength(1);

    await b.resetForm();
    expect(b.filterCount()).toBe(0);
  });
});

describe("routineBuilder step bounds", () => {
  it("narrows a GAME step to the TUOD minute bounds and leaves others on the builder bounds", () => {
    const b: RoutineBuilderContext = routineBuilder("create");
    b.addStep(CATALOG[0]!);
    b.addStep(CATALOG[1]!);
    const [warmUp, game] = b.steps;

    expect(b.stepMinFor(warmUp!)).toBe(b.stepMinMinutes);
    expect(b.stepMaxFor(warmUp!)).toBe(b.stepMaxMinutes);
    expect(b.stepMinFor(game!)).toBe(3);
    expect(b.stepMaxFor(game!)).toBe(30);
  });
});

describe("routineBuilder shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(routineBuilder("create"))).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(routineBuilder("create"), routineBuilder("create")),
    ).toMatchInlineSnapshot(`[]`);
  });
});
