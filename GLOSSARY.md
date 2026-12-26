# Glossary

One name per concept. Use the **Term** in code, docs, issues and UI copy; the
"Not" column lists the words that cause mix-ups. Each row is a short meaning
plus the document that owns the full definition: when they differ, the owner
wins and the row here is corrected.

- **A word of one game** (Killer, Safehouse, Cut-throat): the `## Glossary` of
  its file in `docs/game-rules/rulesets/`.
- **A tag value** (Skill, Mechanic, Pressure, …): `docs/game-rules/TAGS.md`.
- **Adding a row:** only for a word used across several games or layers, or one
  that has been mixed up. Name its owner; a word without one gets defined there
  first.

Owner paths are relative to `docs/architecture/`; `06-Spec/` is
`05-Database/06-Spec/`.

## Playing

| Term | Meaning | Not | Owner |
| --- | --- | --- | --- |
| **Dart** | One thrown dart. The smallest stored fact: aimed at, hit, score. | "throw" for a whole visit | `06-Spec/04-Runtime-Layer.md` § darts |
| **Visit** | One player's go at the oche, usually up to three darts. The word for players, rules and UI. | "round" | `06-Spec/04-Runtime-Layer.md` § turns |
| **Turn** | The stored record of a visit (`turns`, `TurnFact`). Same thing, database and engine word. | a second concept beside visit | `06-Spec/04-Runtime-Layer.md` § turns |
| **Stage** | A stored subdivision of a session that holds turns: `MATCH`, `SET`, `LEG`, `ROUND`, `EXERCISE_BLOCK`, `EXERCISE_SECTION`. | "phase" | `06-Spec/01-Reference-Layer.md` § stage_types |
| **Leg** | In 501, one race from the starting score to zero. A set is a race over legs, a match over legs or sets. | "game" | `06-Spec/04-Runtime-Layer.md` § exercise_stages |
| **Round** | A numbered stage in games without legs, stored once for all seats or once per seat. | a visit | `04-Architecture-patterns.md` § Pattern 18 |
| **Participant** | Who takes part in a session: `PLAYER`, `GUEST` or `DARTBOT`. | "user" | `06-Spec/04-Runtime-Layer.md` § participants |
| **Player** | The person with the account. A guest is a participant, never a player. | any opponent | `06-Spec/03-Player-Layer.md` § players |
| **Seat** | A participant's place in the throwing order, in the configuration snapshot. The active seat is derived, never stored. | "player 2" | `06-Spec/04-Runtime-Layer.md` § Seats |
| **Side** | A group of seats that wins together (`sideKey`). One seat per side today; two in a future 2v2. | a seat | `06-Spec/04-Runtime-Layer.md` § Seats |
| **DartBot** | The computer opponent. | "AI", "CPU" | `08-DartBot.md` |

## Board

| Term | Meaning | Not | Owner |
| --- | --- | --- | --- |
| **Target** | The number aimed at or hit: 1–20, or 25 for the bull. | a zone | `06-Spec/04-Runtime-Layer.md` § darts |
| **Zone** | The scoring area within a target: `SINGLE`, `INNER_SINGLE`, `OUTER_SINGLE`, `DOUBLE`, `TREBLE`, `OUTER_BULL`, `INNER_BULL`, `MISS`. | "multiplier" (derived from the zone) | `06-Spec/01-Reference-Layer.md` § dart_zones |
| **Treble** | The triple ring, in code and data. "Triples" stays only as the name of the Tactics and Mickey Mouse objective. | `TRIPLE` | `06-Spec/01-Reference-Layer.md` § dart_zones |
| **Single** | `SINGLE` is a single whose band is unknown (keypad). A dart placed on the board is always `INNER_SINGLE` or `OUTER_SINGLE`. | one value for all three | `06-Spec/01-Reference-Layer.md` § dart_zones |
| **Intended / hit** | Intended is where the dart was aimed, hit is where it landed. Both are stored per dart. | "target" for the hit | `06-Spec/04-Runtime-Layer.md` § darts |

## Rules and engines

| Term | Meaning | Not | Owner |
| --- | --- | --- | --- |
| **Game type** | A dartboard game: `501`, `CRICKET`. | an exercise type | `06-Spec/01-Reference-Layer.md` § game_types |
| **Ruleset version** | The immutable rules of a game type, one key per version (`501_V2`). A rule change is a new version. | an app release | `06-Spec/01-Reference-Layer.md` § ruleset_versions |
| **Configuration template** | A named, reusable preset for a game type. "Preset" in the UI. | the snapshot | `06-Spec/02-Template-Layer.md` § configuration_templates |
| **Configuration snapshot** | The configuration as copied into a session at its start; it never changes. | a reference to the template | `06-Spec/04-Runtime-Layer.md` § exercise_configurations |
| **Capture mode** | How much detail a session stores: `RECREATIONAL` or `ANALYTICS`. | input mode | `06-Spec/01-Reference-Layer.md` § capture_modes |
| **Input mode** | How the player enters it: `QUICK_SCORE`, `DETAILED_DARTS` or `VISUAL_BOARD`. | capture mode | `06-Spec/01-Reference-Layer.md` § input_modes |
| **Engine** | The object that runs one session's rules: `GameEngine` or `ExerciseEngine`. | the kernel | `04-Architecture-patterns.md` § Pattern 18 |
| **Kernel** | The shared, pure rule logic a family of engines is built on: `TRACK`, `CHECKOUT`, `VISIT_POINTS`, `MARKS`, `ELIMINATION`. | an engine | `04-Architecture-patterns.md` § Rule-kernel families |
| **Fact** | What happened, as stored: stages, turns, darts. | a statistic | `01-Principles.md` |
| **Fold** | Compute a state or statistic by walking the facts in order. | a stored total | `04-Architecture-patterns.md` § Pattern 18 |

## Sessions and training

| Term | Meaning | Not | Owner |
| --- | --- | --- | --- |
| **Activity** | The container of one occasion: one session for a single game, every step's session for a training. | a session | `06-Spec/04-Runtime-Layer.md` § activities |
| **Session** | One played game or exercise (`exercise_sessions`). A game played on its own is stored here too, with exercise type `GAME`. | a whole training, a login | `06-Spec/04-Runtime-Layer.md` § exercise_sessions |
| **Exercise** | A focused, timed part of a training. Its exercise type (`SWITCHING`) picks the engine. | "drill" | `09-Training/01-Routines.md` § 3.3 |
| **Routine** | The definition: an ordered list of configured exercises. What should happen. | a training | `09-Training/01-Routines.md` § 3.1 |
| **Step** | One place in a routine: an exercise with its configuration and duration. | a stage | `06-Spec/02-Template-Layer.md` § routine_steps |
| **Training** | One run of a routine. What actually happened. | a routine | `09-Training/01-Routines.md` § 3.2 |
| **Schedule** | A named week that assigns a routine or rest to each weekday. | a routine | `06-Spec/02-Template-Layer.md` § training_schedules |

## Statistics

| Term | Meaning | Not | Owner |
| --- | --- | --- | --- |
| **3-dart average** | Points per three darts thrown. The career figure leaves out darts at a finishing double where those darts are known. | points per visit | `app/src/modules/stats/scoring-average.module.ts` (repo path) |
| **First nine** | The average over a player's first three visits of a leg. | the first nine legs | `10-Statistics/01-Section-Catalog.md` |
| **Preferred double** | The first double a player leaves and throws from in a checkout attempt, by how often. | best double | `10-Statistics/01-Section-Catalog.md` § 4.1 |
| **Drift** | How far, and which way, darts land off the centre of the target on average or by median. | a miss | `10-Statistics/01-Section-Catalog.md` § 4.1 |
| **Full visit** | A visit of three darts that all hit their target. | a complete visit (three darts thrown) | `10-Statistics/01-Section-Catalog.md` § 4.2 |
| **View** | A `v_*` SQL view: the only thing the API reads statistics from. | a screen | `05-Database/05-Views/00-Overview.md` |
| **Section** | One self-contained block of a statistics page, with its own data request. | a view | `10-Statistics/01-Section-Catalog.md` |
