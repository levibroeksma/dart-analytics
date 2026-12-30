import type { Alpine } from "alpinejs";
import { logoutButton } from "@auth/logout.data";
import { passwordChange } from "@auth/password-change.data";
import { bugReport } from "@lib/bug-report/bug-report.data";
import { toggleData } from "@lib/ui/toggle.data";
import { gameLayoutData } from "@lib/ui/game-layout.data";
import { chartData } from "@lib/ui/chart.data";
import { heatmapCanvas } from "@lib/ui/heatmap-canvas.data";
import { selectMenu } from "@lib/ui/select-menu.data";
import { growingCard } from "@lib/ui/growing-card.data";
import { stepperData } from "@lib/ui/stepper.data";
import { rangeSliderData } from "@lib/ui/range-slider.data";
import { rulesCard } from "@lib/ui/rules-card.data";
import { slideToStartData } from "@lib/ui/slide-to-start.data";
import { seatMorph } from "@lib/ui/seat-morph.data";
import { scoreTween } from "@lib/ui/score-tween.data";
import { cardThrow } from "@lib/ui/card-throw.data";
import { pausedTipsData } from "@lib/ui/paused-tips.data";
import { initialsOf, playerCountLabel } from "@lib/ui/initials";
import {
  bigValueSize,
  legBarStates,
  previewColumnState,
  resultHeroSize,
  ringKeyActive,
  seatValueSize,
} from "@lib/ui/play-display";

export function registerUiData(Alpine: Alpine) {
  Alpine.data("logoutButton", logoutButton);
  Alpine.data("passwordChange", passwordChange);
  Alpine.data("bugReport", bugReport);
  Alpine.data("toggle", toggleData);
  Alpine.data("gameLayout", gameLayoutData);
  Alpine.data("chartData", chartData);
  Alpine.data("heatmapCanvas", heatmapCanvas);
  Alpine.data("growingCard", growingCard);
  Alpine.data("selectMenu", selectMenu);
  Alpine.data("stepper", stepperData);
  Alpine.data("rangeSlider", rangeSliderData);
  Alpine.data("rulesCard", rulesCard);
  Alpine.data("slideToStart", slideToStartData);
  Alpine.data("seatMorph", seatMorph);
  Alpine.data("scoreTween", scoreTween);
  Alpine.data("cardThrow", cardThrow);
  Alpine.data("pausedTips", pausedTipsData);
  Alpine.magic("initials", () => initialsOf);
  Alpine.magic("playerCount", () => playerCountLabel);
  Alpine.magic("bigValueSize", () => bigValueSize);
  Alpine.magic("seatValueSize", () => seatValueSize);
  Alpine.magic("resultHeroSize", () => resultHeroSize);
  Alpine.magic("legBarStates", () => legBarStates);
  Alpine.magic("previewColumnState", () => previewColumnState);
  Alpine.magic("ringKeyActive", () => ringKeyActive);
}
