import { describe, it, expect, vi } from "vitest";
import type { Alpine } from "alpinejs";
import { registerUiData } from "@lib/client/alpine/register-ui-data";
import { logoutButton } from "@auth/logout.data";
import { passwordChange } from "@auth/password-change.data";
import { bugReport } from "@lib/bug-report/bug-report.data";
import { toggleData } from "@lib/ui/toggle.data";
import { gameLayoutData } from "@lib/ui/game-layout.data";
import { chartData } from "@lib/ui/chart.data";
import { heatmapCanvas } from "@lib/ui/heatmap-canvas.data";
import { growingCard } from "@lib/ui/growing-card.data";
import { selectMenu } from "@lib/ui/select-menu.data";
import { stepperData } from "@lib/ui/stepper.data";
import { rangeSliderData } from "@lib/ui/range-slider.data";
import { slideToStartData } from "@lib/ui/slide-to-start.data";
import { seatMorph } from "@lib/ui/seat-morph.data";
import { scoreTween } from "@lib/ui/score-tween.data";
import { rulesCard } from "@lib/ui/rules-card.data";
import { cardThrow } from "@lib/ui/card-throw.data";
import { pausedTipsData } from "@lib/ui/paused-tips.data";
import { initialsOf, playerCountLabel } from "@lib/ui/initials";
import {
  bigValueSize,
  legBarStates,
  previewColumnState,
  ringKeyActive,
  seatValueSize,
  resultHeroSize,
} from "@lib/ui/play-display";

describe("registerUiData", () => {
  it("registers selectMenu as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("selectMenu", selectMenu);
  });

  it("registers logoutButton as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("logoutButton", logoutButton);
  });

  it("registers passwordChange as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("passwordChange", passwordChange);
  });

  it("registers bugReport as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("bugReport", bugReport);
  });

  it("registers toggle as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("toggle", toggleData);
  });

  it("registers gameLayout as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("gameLayout", gameLayoutData);
  });

  it("registers rulesCard as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("rulesCard", rulesCard);
  });

  it("registers heatmapCanvas as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("heatmapCanvas", heatmapCanvas);
  });

  it("registers chartData as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("chartData", chartData);
  });

  it("registers cardThrow as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("cardThrow", cardThrow);
  });

  it("registers pausedTips as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("pausedTips", pausedTipsData);
  });

  it("registers growingCard as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("growingCard", growingCard);
  });

  it("registers stepper as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("stepper", stepperData);
  });

  it("registers rangeSlider as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("rangeSlider", rangeSliderData);
  });

  it("registers slideToStart as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("slideToStart", slideToStartData);
  });

  it("registers seatMorph as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("seatMorph", seatMorph);
  });

  it("registers scoreTween as an Alpine data factory", () => {
    const data = vi.fn();
    registerUiData({ data, magic: vi.fn() } as unknown as Alpine);
    expect(data).toHaveBeenCalledWith("scoreTween", scoreTween);
  });

  it("registers $initials and $playerCount as Alpine magics", () => {
    const magic = vi.fn();
    registerUiData({ data: vi.fn(), magic } as unknown as Alpine);
    const getters = Object.fromEntries(
      magic.mock.calls.map(([name, getter]) => [name, getter()]),
    );
    expect(getters.initials).toBe(initialsOf);
    expect(getters.playerCount).toBe(playerCountLabel);
  });

  it("registers the play display helpers as Alpine magics", () => {
    const magic = vi.fn();
    registerUiData({ data: vi.fn(), magic } as unknown as Alpine);
    const getters = Object.fromEntries(
      magic.mock.calls.map(([name, getter]) => [name, getter()]),
    );
    expect(getters.bigValueSize).toBe(bigValueSize);
    expect(getters.seatValueSize).toBe(seatValueSize);
    expect(getters.resultHeroSize).toBe(resultHeroSize);
    expect(getters.legBarStates).toBe(legBarStates);
    expect(getters.previewColumnState).toBe(previewColumnState);
    expect(getters.ringKeyActive).toBe(ringKeyActive);
  });
});
