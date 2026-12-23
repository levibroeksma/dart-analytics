import { CheckoutTiersEngine } from "@modules/training/exercises/checkout-tiers.engine.module";
import { summariseCheckoutTiers } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const checkoutTiersAdapter = dartExerciseAdapter({
  key: "CHECKOUT_TIERS",
  headerLabel: "Hubbe",
  title: "Hubbe",
  panel: "checkout-tiers",
  rulesetKey: "CHECKOUT_TIERS_V1",
  slot: "checkoutTiersEngine",
  engineClass: CheckoutTiersEngine,
  summarise: (engine) => summariseCheckoutTiers(engine.state()),
});
