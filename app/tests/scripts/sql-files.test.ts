import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  headerProblems,
  isTimestampName,
  type SqlKind,
} from "../../scripts/new-sql";

const range = (to: number, retired: number[] = []): number[] =>
  Array.from({ length: to }, (_, i) => i + 1).filter(
    (n) => !retired.includes(n),
  );

/**
 * The numbered files are history: applied migrations keep their names, because
 * dbmate reads the version from the file name. The set is closed, so an
 * accidental gap (a file deleted or never committed) still fails.
 *
 * Seed 0024 is the one retired seed number: its rows were erased by migration
 * 0048. No verification script ever had a number from 0093 to 0104.
 */
const DIRECTORIES: {
  kind: SqlKind;
  dir: string;
  frozenMax: number;
  /** Numbered files that exist; the set never grows. */
  frozenCount: number;
  retired: number[];
  contiguous: boolean;
}[] = [
  {
    kind: "migration",
    dir: "migrations",
    frozenMax: 58,
    frozenCount: 58,
    retired: [],
    contiguous: true,
  },
  {
    kind: "seed",
    dir: "seeds",
    frozenMax: 106,
    frozenCount: 105,
    retired: [24],
    contiguous: true,
  },
  {
    // Numbered after the seed or migration they prove, so gaps and shared
    // numbers were always normal here.
    kind: "verification",
    dir: "verification",
    frozenMax: 105,
    frozenCount: 95,
    retired: range(104, range(92, [])),
    contiguous: false,
  },
];

const NUMBERED = /^(\d{4})_[a-z0-9_]+\.sql$/;

describe.each(DIRECTORIES)(
  "database/$dir file names",
  ({ dir, frozenMax, frozenCount, retired, contiguous }) => {
    const path = fileURLToPath(
      new URL(`../../../database/${dir}`, import.meta.url),
    );
    const names = readdirSync(path).filter((name) => name.endsWith(".sql"));
    const numbered = names.filter((name) => NUMBERED.test(name));
    const numbers = numbered.map((name) => Number(name.split("_")[0]));

    it("gives every new file a UTC timestamp name", () => {
      const refused = names.filter((name) => {
        const number = Number(NUMBERED.exec(name)?.[1] ?? Number.NaN);
        const frozen = number <= frozenMax && !retired.includes(number);
        return !frozen && !isTimestampName(name);
      });
      expect(
        refused,
        `the 4-digit range is closed at ${frozenMax}: run \`npm run db:new\` for a timestamp name`,
      ).toEqual([]);
    });

    it("adds no file to the numbered set", () => {
      expect(numbered).toHaveLength(frozenCount);
    });

    it("gives every new file its own version", () => {
      const versions = names
        .filter(isTimestampName)
        .map((name) => name.split("_")[0]);
      expect(versions.filter((v, i) => versions.indexOf(v) !== i)).toEqual([]);
    });

    it.runIf(contiguous)("keeps the frozen numbers without a gap", () => {
      const frozen = numbers
        .filter((n) => n <= frozenMax)
        .sort((a, b) => a - b);
      expect(frozen).toEqual(range(frozenMax, retired));
      expect(new Set(numbers).size).toBe(numbers.length);
    });

    it("states the purpose of every new file in its header", () => {
      const problems = names
        .filter(isTimestampName)
        .flatMap((name) =>
          headerProblems(name, readFileSync(`${path}/${name}`, "utf8")),
        );
      expect(problems).toEqual([]);
    });
  },
);
