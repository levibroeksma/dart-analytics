# Checkout Trivia design

Date: 2026-12-27. Drawn in the Darts Analytics Screens artifact ("Checkout Trivia.html") and approved by the owner the same day, after a first design with a dart keypad was rejected in favour of multiple choice.

- **Rules:** `docs/game-rules/training/trivia/checkouts.md`.
- **Architecture:** `docs/architecture/09-Training/02-Trivia.md`.
- **Settings:** finish in (all, 2 darts, 3 darts), checkout range 41 to 170, number of questions (default 25).
- **Play:** the number in a card, four answers in a 2×2 grid, "Question n of m" in the header. A tap goes to the next question without feedback. The last answer is confirmed first and can be changed.
- **Results:** correct out of total, counts for Preferred, Alternate and Incorrect, then every question. Teal, amber and red give the tier; the info button opens "If you miss".
- **Training page:** a second trivia card beside Quick Subtract.
- **Phone on its side:** number left, answers right. **Tablet:** the settings stand in a centred column, larger answers.
- **Persistence:** none, and no capture mode, stage or turn mapping (D0261). Were it ever kept, the fact is one row per question: target, answer, position.
