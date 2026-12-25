"use strict";

import persist from "@alpinejs/persist";
import collapse from "@alpinejs/collapse";
import sort from "@alpinejs/sort";

import type { Alpine } from "alpinejs";

import { registerStores } from "./register-stores";
import { registerRouteData } from "./register-route-data";
import { registerUiData } from "./register-ui-data";
import { bugReportsEnabled } from "@lib/bug-report/enabled";
import { recordScreen } from "@lib/bug-report/trail";
import { installDevRequestCounter } from "../dev-request-counter";

export default (Alpine: Alpine) => {
  Alpine.plugin(persist);
  Alpine.plugin(collapse);
  Alpine.plugin(sort);
  registerStores(Alpine);
  registerRouteData(Alpine);
  registerUiData(Alpine);
  if (bugReportsEnabled) recordScreen(window.location.pathname);
  if (import.meta.env.DEV) installDevRequestCounter();
};
