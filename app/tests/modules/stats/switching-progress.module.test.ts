import { describe, expect, it } from "vitest";
import { zoneCentroid } from "@lib/game/board/board-geometry.module";
import {
  SWITCHING_EXERCISES,
  switchingProgress,
} from "@modules/stats/switching-progress.module";
import type { DartZoneKey, SwitchingDartRow } from "@modules/types";

/** A dart in the treble 20 of Switching, unless `fields` say otherwise. */
function dart(fields: Partial<SwitchingDartRow> = {}): SwitchingDartRow {
  return {
    exerciseTypeKey: "SWITCHING",
    visitKey: "v1",
    dartNumber: 1,
    intendedTargetNumber: 20,
    intendedZoneKey: "TREBLE",
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE",
    locationX: null,
    locationY: null,
    ...fields,
  };
}

/** A visit of one exercise at one target; each entry is the bed a dart landed in. */
function visit(
  visitKey: string,
  fields: Partial<SwitchingDartRow>,
  landed: [number, DartZoneKey][],
): SwitchingDartRow[] {
  return landed.map(([hitTargetNumber, hitZoneKey], index) =>
    dart({
      ...fields,
      visitKey,
      dartNumber: index + 1,
      hitTargetNumber,
      hitZoneKey,
    }),
  );
}

const DOUBLE_16 = {
  exerciseTypeKey: "DOUBLE_PATTERN",
  intendedTargetNumber: 16,
  intendedZoneKey: "DOUBLE",
} as const;

describe("what counts as a hit", () => {
  it.each([
    ["SWITCHING", "TREBLE"],
    ["SWITCHBLADE", "TREBLE"],
    ["CRICKET_NUMBERS", null],
  ] as const)("%s takes any ring of the number", (key, intendedZoneKey) => {
    const fields = { exerciseTypeKey: key, intendedZoneKey };
    const { segment } = switchingProgress([
      dart({ ...fields, hitZoneKey: "OUTER_SINGLE" }),
      dart({ ...fields, hitZoneKey: "DOUBLE" }),
      dart(fields),
      dart({ ...fields, hitTargetNumber: 5 }),
      dart({ ...fields, hitTargetNumber: null, hitZoneKey: "MISS" }),
    ]);
    expect(segment).toMatchObject({
      darts: 5,
      latest: { hits: 3, trebles: 1 },
    });
  });

  it("takes either bull for a segment dart at the bull", () => {
    const bull = { intendedTargetNumber: 25, hitTargetNumber: 25 };
    const { segment } = switchingProgress([
      dart({ ...bull, hitZoneKey: "OUTER_BULL" }),
      dart({ ...bull, hitZoneKey: "INNER_BULL" }),
      dart({ intendedTargetNumber: 25 }),
    ]);
    expect(segment.latest).toMatchObject({ darts: 3, hits: 2, trebles: 0 });
  });

  it("takes only the exact bed for doubles and trebles", () => {
    const { double, treble, segment } = switchingProgress([
      dart({ ...DOUBLE_16, hitTargetNumber: 16, hitZoneKey: "DOUBLE" }),
      dart({ ...DOUBLE_16, hitTargetNumber: 16, hitZoneKey: "OUTER_SINGLE" }),
      dart({ exerciseTypeKey: "RANDOM_TARGETS" }),
      dart({ exerciseTypeKey: "RANDOM_TARGETS", hitZoneKey: "OUTER_SINGLE" }),
    ]);
    expect(double.latest).toMatchObject({ darts: 2, hits: 1 });
    expect(treble.latest).toMatchObject({ darts: 2, hits: 1 });
    expect(segment.darts).toBe(0);
  });
});

describe("Random Targets on its own", () => {
  const random = { exerciseTypeKey: "RANDOM_TARGETS" } as const;
  const aimed = (
    intendedTargetNumber: number,
    intendedZoneKey: DartZoneKey,
    hitZoneKey: DartZoneKey,
    rest: Partial<SwitchingDartRow> = {},
  ) =>
    dart({
      ...random,
      intendedTargetNumber,
      intendedZoneKey,
      hitTargetNumber: intendedTargetNumber,
      hitZoneKey,
      ...rest,
    });

  it("counts singles in either ring, each bull apart, and full visits", () => {
    const { randomTargets } = switchingProgress([
      aimed(3, "SINGLE", "INNER_SINGLE", { dartNumber: 1 }),
      aimed(6, "DOUBLE", "DOUBLE", { dartNumber: 2 }),
      aimed(25, "OUTER_BULL", "OUTER_BULL", { dartNumber: 3 }),
      aimed(3, "SINGLE", "TREBLE", { visitKey: "v2", dartNumber: 1 }),
      aimed(25, "INNER_BULL", "OUTER_BULL", { visitKey: "v2", dartNumber: 2 }),
      aimed(7, "TREBLE", "TREBLE", { visitKey: "v2", dartNumber: 3 }),
      aimed(9, "SINGLE", "OUTER_SINGLE", { visitKey: "v3", dartNumber: 1 }),
    ]);
    expect(randomTargets).toEqual({
      single: { darts: 3, hits: 2 },
      bull: { darts: 2, hits: 1 },
      visits: 2,
      fullVisits: 1,
    });
  });

  it("keeps its mixed visits out of an aim's full visits", () => {
    const rows = visit("v1", { ...random }, [
      [20, "TREBLE"],
      [20, "TREBLE"],
      [20, "TREBLE"],
    ]);
    expect(switchingProgress(rows).treble.visits).toBeNull();
  });
});

describe("visits", () => {
  it("counts three-dart visits by hits and skips shorter ones", () => {
    const { segment } = switchingProgress([
      ...visit("full", {}, [
        [20, "TREBLE"],
        [20, "OUTER_SINGLE"],
        [20, "INNER_SINGLE"],
      ]),
      ...visit("one", {}, [
        [20, "TREBLE"],
        [5, "TREBLE"],
        [1, "TREBLE"],
      ]),
      ...visit("short", {}, [[20, "TREBLE"]]),
    ]);
    expect(segment.visits).toEqual([0, 1, 0, 1]);
  });
});

describe("dart in the visit", () => {
  const thrown = (dartNumber: number, target: number, darts: number) =>
    Array.from({ length: darts }, () =>
      dart({ dartNumber, intendedTargetNumber: target }),
    );

  it("names a dart's target from nine in ten darts at it", () => {
    const { segment } = switchingProgress([
      ...thrown(1, 20, 9),
      ...thrown(1, 19, 1),
      ...thrown(2, 19, 8),
      ...thrown(2, 20, 2),
    ]);
    expect(segment.byDart).toEqual([
      { dartNumber: 1, darts: 10, hits: 9, target: 20 },
      { dartNumber: 2, darts: 10, hits: 2, target: null },
      { dartNumber: 3, darts: 0, hits: 0, target: null },
    ]);
  });
});

describe("drift", () => {
  /** The first bed of a dart at `number`, landed at board millimetres. */
  const bedAt = (
    number: number,
    x: number,
    y: number,
    fields: Partial<SwitchingDartRow> = {},
  ) => {
    const { segment, double } = switchingProgress([
      dart({
        intendedTargetNumber: number,
        locationX: x,
        locationY: y,
        ...fields,
      }),
    ]);
    return [...segment.beds, ...double.beds][0]!;
  };

  it("measures a segment sideways only, whatever the height", () => {
    for (const y of [-60, -103, -166]) {
      const { drift } = bedAt(20, 4, y);
      expect(drift!.x).toBeCloseTo(4);
      expect(drift!.y).toBe(0);
    }
  });

  it.each([
    [20, 5, 1],
    [18, 1, 4],
    [19, 7, 3],
    [3, 19, 17],
  ])(
    "names the neighbours of %i as the thrower sees them",
    (n, left, right) => {
      const { sides } = bedAt(n, 0, 0);
      expect([sides!.left.number, sides!.right.number]).toEqual([left, right]);
    },
  );

  it.each([20, 18, 19, 3])(
    "is positive towards the right neighbour of %i",
    (number) => {
      const own = zoneCentroid(number, "TREBLE")!;
      const { right } = bedAt(number, own.x, own.y).sides!;
      const beside = zoneCentroid(right.number, "TREBLE")!;
      expect(bedAt(number, own.x, own.y).drift!.x).toBeCloseTo(0);
      expect(bedAt(number, beside.x, beside.y).drift!.x).toBeGreaterThan(30);
    },
  );

  it("counts the darts that landed on each neighbour", () => {
    const { segment } = switchingProgress([
      dart({ hitTargetNumber: 5 }),
      dart({ hitTargetNumber: 5, hitZoneKey: "DOUBLE" }),
      dart({ hitTargetNumber: 1 }),
      dart({ hitTargetNumber: 12 }),
    ]);
    expect(segment.beds[0]!.sides).toEqual({
      left: { number: 5, misses: 2 },
      right: { number: 1, misses: 1 },
    });
  });

  it("measures a double from its centre, without sides", () => {
    const centre = zoneCentroid(16, "DOUBLE")!;
    const bed = bedAt(16, centre.x - 3, centre.y + 5, DOUBLE_16);
    expect(bed.drift!.x).toBeCloseTo(-3);
    expect(bed.drift!.y).toBeCloseTo(5);
    expect(bed.sides).toBeNull();
  });

  it("gives the bull a drift but leaves it out of the judged distance", () => {
    const { segment } = switchingProgress([
      dart({ intendedTargetNumber: 25, locationX: 6, locationY: -2 }),
      dart({ locationX: 9, locationY: -103 }),
    ]);
    expect(segment.latest.medianMm).toBeCloseTo(9);
    expect(segment.beds.at(-1)).toMatchObject({
      number: 25,
      drift: { x: 6, y: -2 },
      sides: null,
    });
  });

  it("counts a dart without a landing point but does not measure it", () => {
    const { segment } = switchingProgress([dart()]);
    expect(segment.latest).toMatchObject({ darts: 1, medianMm: null });
    expect(segment.beds[0]!.drift).toBeNull();
  });
});

describe("switchingProgress", () => {
  it("compares each aim's own darts", () => {
    const { segment, double } = switchingProgress([
      ...Array.from({ length: 300 }, () => dart(DOUBLE_16)),
      ...Array.from({ length: 300 }, () =>
        dart({ locationX: 5, locationY: -103 }),
      ),
      ...Array.from({ length: 300 }, () =>
        dart({ locationX: 9, locationY: -103 }),
      ),
    ]);
    expect(segment).toMatchObject({ darts: 600, verdict: "BETTER" });
    expect(double).toMatchObject({ darts: 300, previous: null });
  });

  it("answers zeros without darts", () => {
    const { segment, randomTargets } = switchingProgress([]);
    expect(segment).toMatchObject({ darts: 0, beds: [], visits: null });
    expect(randomTargets.visits).toBe(0);
    expect(SWITCHING_EXERCISES).toHaveLength(5);
  });
});
