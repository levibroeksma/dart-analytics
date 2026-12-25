import { describe, expect, it } from "vitest";
import {
  bestDoubles,
  dartsInVisit,
  doubleList,
  doublesDrift,
  doublesHero,
  missShares,
  preferredView,
} from "@lib/stats/doubles/routine-doubles-view";
import type { DoublesProgress, DoublesWindow } from "@modules/types";
import { NO_ROUTINE_DOUBLES, ROUTINE_DOUBLES } from "./routine-doubles-fixture";

function progress(overrides: Partial<DoublesProgress>): DoublesProgress {
  return { ...ROUTINE_DOUBLES, ...overrides };
}

function window(overrides: Partial<DoublesWindow>): DoublesWindow {
  return { ...ROUTINE_DOUBLES.latest, ...overrides };
}

function doubles(...rows: [number, number, number][]) {
  return progress({
    doubles: rows.map(([number, hits, darts]) => ({ number, hits, darts })),
  });
}

describe("doublesHero", () => {
  it("shows the latest group against the one before", () => {
    expect(doublesHero(ROUTINE_DOUBLES)).toMatchObject({
      scope: "Last 300 vs 300 before",
      rate: "9.0%",
      verdict: "Same",
      tone: "neutral",
      comparison: {
        distance: "26.4 mm",
        change: "1.3 mm closer",
        previousRate: "10.7%",
        previousDistance: "27.7 mm",
        sentence: "Judged on distance. It counts as better from 3.5 mm closer.",
      },
      untilComparison: null,
    });
    expect(doublesHero(ROUTINE_DOUBLES).comparison!.marker).toBeCloseTo(
      59.29,
      1,
    );
  });

  it.each([
    [28.4, 26.4, "2.0 mm further"],
    [26.4, 26.4, "No change"],
    [26.4, 26.43, "No change"],
  ])("words %d mm after %d mm as %s", (latest, previous, change) => {
    const hero = doublesHero(
      progress({
        latest: window({ medianMm: latest }),
        previous: window({ medianMm: previous }),
      }),
    );
    expect(hero.comparison!.change).toBe(change);
  });

  it("keeps the marker on the scale", () => {
    const marker = (latest: number, previous: number) =>
      doublesHero(
        progress({
          latest: window({ medianMm: latest }),
          previous: window({ medianMm: previous }),
        }),
      ).comparison!.marker;
    expect(marker(10, 60)).toBe(98);
    expect(marker(60, 10)).toBe(2);
    expect(marker(20, 23.5)).toBe(75);
  });

  it("colours better and worse", () => {
    expect(doublesHero(progress({ verdict: "BETTER" }))).toMatchObject({
      verdict: "Better",
      tone: "good",
    });
    expect(doublesHero(progress({ verdict: "WORSE" }))).toMatchObject({
      verdict: "Worse",
      tone: "bad",
    });
  });

  it("explains a verdict the hit rate contradicts", () => {
    const against =
      "Your hit rate moved the other way. Distance decides, because it is the steadier measure.";
    const sentence = (verdict: "BETTER" | "WORSE", hits: number) =>
      doublesHero(
        progress({
          verdict,
          latest: window({ hits }),
          previous: window({ hits: 30 }),
        }),
      ).comparison!.sentence;
    expect(sentence("BETTER", 20)).toBe(against);
    expect(sentence("WORSE", 40)).toBe(against);
    expect(sentence("BETTER", 40)).not.toBe(against);
    expect(sentence("WORSE", 30)).not.toBe(against);
  });

  it("counts down to the first comparison", () => {
    const few = progress({
      darts: 214,
      latest: window({ darts: 214, hits: 21 }),
      previous: null,
      verdict: null,
    });
    expect(doublesHero(few)).toMatchObject({
      scope: "All darts so far",
      rate: "9.8%",
      verdict: "Too few darts",
      tone: "neutral",
      comparison: null,
      untilComparison: {
        count: "214 / 600",
        sentence:
          "386 more routine darts at doubles, and you can see whether you are improving.",
      },
    });
    expect(doublesHero(few).untilComparison!.width).toBeCloseTo(35.67, 1);
  });

  it("has a dash for a rate without darts", () => {
    expect(doublesHero(NO_ROUTINE_DOUBLES)).toMatchObject({
      rate: "–",
      untilComparison: { count: "0 / 600", width: 0 },
    });
  });

  it("has dashes for a distance without landing points", () => {
    const hero = doublesHero(
      progress({ verdict: null, latest: window({ medianMm: null }) }),
    );
    expect(hero.verdict).toBe("No distance");
    expect(hero.comparison).toMatchObject({
      distance: "–",
      change: "–",
      marker: null,
    });
  });
});

describe("bestDoubles", () => {
  it("names the highest rate, the most hits and the lowest rate", () => {
    expect(bestDoubles(ROUTINE_DOUBLES)).toEqual({
      highest: { name: "D1", value: "20.0%", detail: "3 of 15" },
      most: { name: "D8", value: "15 hits", detail: "80 darts" },
      lowest: { name: "D19", value: "0.0%", detail: "0 of 6" },
    });
  });

  it("breaks rate ties by darts, then the lower number", () => {
    const tied = bestDoubles(doubles([4, 1, 10], [8, 2, 20], [2, 2, 20]));
    expect(tied.highest.name).toBe("D2");
    expect(tied.lowest.name).toBe("D2");
  });

  it("breaks hit ties by rate, then the lower number", () => {
    expect(bestDoubles(doubles([4, 2, 20], [8, 2, 10])).most.name).toBe("D8");
    expect(bestDoubles(doubles([8, 2, 10], [4, 2, 10])).most.name).toBe("D4");
  });

  it("names no best double before the first hit", () => {
    const none = bestDoubles(doubles([16, 0, 9]));
    expect(none.highest).toEqual({
      name: "–",
      value: "No hits yet",
      detail: "",
    });
    expect(none.most).toEqual(none.highest);
    expect(none.lowest.name).toBe("D16");
  });

  it("words one hit and one dart", () => {
    expect(bestDoubles(doubles([16, 1, 1])).most).toEqual({
      name: "D16",
      value: "1 hit",
      detail: "1 dart",
    });
  });
});

describe("doubleList", () => {
  it("sorts by rate or by hits, the bar relative to the first row", () => {
    const byRate = doubleList(ROUTINE_DOUBLES, "rate");
    expect(byRate.slice(0, 3).map((row) => row.name)).toEqual([
      "D1",
      "D8",
      "D6",
    ]);
    expect(byRate[0]).toEqual({
      name: "D1",
      detail: "3 of 15",
      rate: "20.0%",
      width: 100,
    });
    const byHits = doubleList(ROUTINE_DOUBLES, "hits");
    expect(byHits.slice(0, 3).map((row) => row.name)).toEqual([
      "D8",
      "D6",
      "D12",
    ]);
    expect(byHits[1]!.width).toBeCloseTo(66.7, 1);
  });

  it("has empty bars before the first hit", () => {
    expect(doubleList(doubles([16, 0, 9]), "rate")[0]!.width).toBe(0);
  });
});

describe("preferredView", () => {
  it("shows the top three, their share and that double's hit rate", () => {
    const view = preferredView(ROUTINE_DOUBLES);
    expect(view.rows).toMatchObject([
      { name: "D16", share: "31.0%", hitRate: "6.3%", width: 100 },
      { name: "D20", share: "28.3%", hitRate: "7.3%" },
      { name: "Bull", share: "8.0%", hitRate: "–" },
    ]);
    expect(view.caption).toBe("226 times you left yourself a double");
  });

  it("has a dash for a double without routine darts, and words one time", () => {
    const view = preferredView(
      progress({
        preferred: { attempts: 1, doubles: [{ finish: 4, attempts: 1 }] },
      }),
    );
    expect(view.rows[0]).toMatchObject({ name: "D2", hitRate: "–" });
    expect(view.caption).toBe("1 time you left yourself a double");
  });

  it("is empty without attempts", () => {
    expect(preferredView(NO_ROUTINE_DOUBLES).rows).toEqual([]);
  });
});

describe("doublesDrift", () => {
  it("words the offset and the spread of the latest group", () => {
    expect(doublesDrift(ROUTINE_DOUBLES)).toEqual({
      scope: "Last 300",
      text: "4 mm low",
      spread: "Half your darts land within 26 mm of the double",
      mark: { radius: 26.4, x: 0, y: 4.1 },
    });
  });

  it("covers all darts before the first comparison", () => {
    expect(doublesDrift(progress({ previous: null })).scope).toBe("All darts");
  });

  it("keeps the drawing inside its circle", () => {
    const far = doublesDrift(
      progress({ latest: window({ medianMm: 80, driftX: -60, driftY: 0 }) }),
    );
    expect(far.mark).toEqual({ radius: 38, x: -36, y: 0 });
  });

  it("draws nothing without landing points", () => {
    expect(doublesDrift(NO_ROUTINE_DOUBLES)).toMatchObject({
      text: "–",
      spread: "No landing points yet",
      mark: null,
    });
  });
});

describe("missShares", () => {
  it("splits the misses, not all darts", () => {
    expect(
      missShares(ROUTINE_DOUBLES).map(({ name, share }) => [name, share]),
    ).toEqual([
      ["Outside", "49.6%"],
      ["Inside", "42.2%"],
      ["Other", "8.2%"],
    ]);
  });

  it("has dashes without misses", () => {
    expect(missShares(NO_ROUTINE_DOUBLES)[0]).toEqual({
      name: "Outside",
      share: "–",
      width: 0,
    });
  });
});

describe("dartsInVisit", () => {
  it("marks the dart with the highest rate", () => {
    const darts = dartsInVisit(ROUTINE_DOUBLES);
    expect(darts.map(({ name, rate, best }) => [name, rate, best])).toEqual([
      ["1st", "8.0%", false],
      ["2nd", "14.5%", true],
      ["3rd", "8.5%", false],
    ]);
    expect(darts[1]!.width).toBe(100);
  });

  it("marks none before the first hit", () => {
    for (const dart of dartsInVisit(NO_ROUTINE_DOUBLES))
      expect(dart).toMatchObject({ rate: "–", width: 0, best: false });
  });
});
