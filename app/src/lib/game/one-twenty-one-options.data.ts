/** Stop-mode choices on the 121 setup form; the label of `TARGET` is the cap. */
export const ONE_TWENTY_ONE_FORMATS = [
  { value: "TARGET", label: "170" },
  { value: "ROUNDS", label: "Rounds" },
  { value: "MINUTES", label: "Time" },
];

export const ONE_TWENTY_ONE_SOLO_HINT =
  "Rounds and Time are solo only — with a guest or bot, check out 170 to win.";

/** The ladder toggles of `121_V3`: `model` is the setup field, `hint` an Alpine expression. */
export const ONE_TWENTY_ONE_LADDER_SETTINGS = [
  {
    label: "DART BUDGET",
    model: "dartBudget",
    options: [
      { value: "3", label: "3" },
      { value: "6", label: "6" },
      { value: "9", label: "9" },
    ],
    hint: "'Darts you get to check out each target.'",
  },
  {
    label: "ON FAIL",
    model: "failRule",
    options: [
      { value: "EASY", label: "Easy" },
      { value: "HARD", label: "Hard" },
      { value: "EXTREME", label: "Extreme" },
    ],
    hint: "failRule === 'EXTREME' ? 'Miss a target and you go back to 121.' : failRule === 'HARD' ? 'Miss a target and it drops by one.' : 'Miss a target and you try it again.'",
  },
];

/** The rules card on the 121 setup form. */
export const ONE_TWENTY_ONE_INFO = {
  title: "121 rules",
  description:
    "Start at 121 and check out to exactly zero on a double, within your dart budget: 3, 6 or 9 darts. Check out and the target climbs by one — 122, 123, and so on. Miss and the fail rule decides: Easy repeats the target, Hard drops it by one, Extreme sends you back to 121. With Safehouse on, a 3-dart checkout sets a floor you cannot fall below. Check out 170 to win, or stop after your chosen number of rounds or minutes.",
};
