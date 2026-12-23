import { CheckoutPyramidEngine } from "@modules/training/exercises/checkout-pyramid.engine.module";
import { summariseCheckoutPyramid } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const checkoutPyramidAdapter = dartExerciseAdapter({
  key: "CHECKOUT_PYRAMID",
  headerLabel: "Finishing Pyramid",
  title: "Finishing Pyramid",
  panel: "checkout-pyramid",
  rulesetKey: "CHECKOUT_PYRAMID_V1",
  slot: "checkoutPyramidEngine",
  engineClass: CheckoutPyramidEngine,
  summarise: (engine) => summariseCheckoutPyramid(engine.state()),
});
