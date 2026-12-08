import { describe, expect, it } from "vitest";
import { ConfigurationPreset } from "@routes/configuration-templates/types";

const preset = {
  configurationTemplateId: "ct-1",
  gameTypeKey: "X01",
  name: "501 double out",
  description: null,
  configuration: { starting_score: 501, legs_to_win: 1 },
  isSystemTemplate: true,
};

describe("ConfigurationPreset", () => {
  it("accepts a preset whose configuration is a string-keyed object", () => {
    expect(ConfigurationPreset.safeParse(preset).success).toBe(true);
  });

  it("rejects a preset whose configuration is not an object", () => {
    expect(
      ConfigurationPreset.safeParse({ ...preset, configuration: [501] })
        .success,
    ).toBe(false);
  });
});
