# Scene Ledger: idea board and plan

Working title: **Scene Ledger** (rename freely). A GM companion for the Daggerheart TTRPG.
This file is the starting plan. Update it as decisions are made; keep "Decided" and "Open" accurate.

**Pitch:** a table-side companion that answers *"how hard should this hit?"* in seconds and keeps a light log of the current scene. Guidelines, not a scenario generator. The GM decides the story; the app gives the right size for it.

**Two ways to use it (owner, 2026-12-03):**
1. **Digital helper at the table:** a ledger for the scene on a laptop or tablet.
2. **Printable source material for a paper campaign:** cards, fight sheets and reference pages to print and use without a screen.

Design every feature so it works in both: the screen first, with a clean print version.

---

## Decided (2026-12-02, by the owner)

| Topic | Decision |
|---|---|
| Devices | Laptop and tablet first; usable on a phone, but we don't design around it. |
| Scenes | One scene at a time. |
| Open source | Yes, from the start: MIT for our code. The repo is private for now and goes public once there is something to show. |
| Hosting | Static web app on GitHub Pages, deployed by GitHub Actions. A Pages site from a private repo needs a paid plan, so the repo goes public before the first deploy. |
| Rules numbers | **Public app, encrypted numbers, added at deploy time** (see "Licence"). No email to Darrington Press. |
| Name | "Scene Ledger" for now. "Daggerheart" may not be in the title (DPCGL §2.5); "Compatible with Daggerheart" in the description is fine. |
| Countdowns | **In v1**, with every SRD countdown type to pick from (block 6). |
| Damage control | **Cycle light → typical → harsh, default typical.** A scene-level "consequence level" sets the default for the whole scene (low- or high-consequence fight); each suggestion can still be cycled on its own. |
| House rules | The owner has none. Ship **suggested consequences** in our own words instead. A house-rules editor moves to the parking lot. |
| Going public | As soon as there is a **first visual design** worth showing (roadmap step 4), before the first Pages deploy. |

## Open (ask the owner)
- None right now. Raise new questions here as they come up.

---

## Research summary (verified 2026-12-02)

Sources are kept locally in `srd/` (git-ignored, never commit them): SRD 2.0 PDF (25 Aug 2026), DPCGL 2.0 PDF, and text extracted from both (`*.txt`). Page numbers below are PDF pages.

**What the SRD 2.0 offers for this app:**
| Need | Where |
|---|---|
| Adversary stat benchmarks per tier (attack modifier, damage dice range, Difficulty, damage thresholds) | p.95 |
| Environment benchmarks per tier (damage dice range, Difficulty) | p.159 |
| Environment types (Exploration, Social, Traversal, Event) and stat block fields | p.158–159 |
| Adversary types (Bruiser, Horde, Leader, Minion, Ranged, Skulk, Social, Solo, Standard, Support) | p.93–94 |
| Tier ↔ level mapping | tier sections in Leveling Up |
| Damage → HP marked via Major/Severe thresholds | p.50 |
| GM guidance per roll outcome, soft vs hard moves, example GM moves | p.86–87 |
| Fear rules (cap, carry-over, what to spend it on) and a **Fear-per-scene-type table** | p.87–88 |
| Countdowns: standard, dynamic (progress/consequence advancement per outcome), advanced variants | p.91 |
| Conditions: Hidden, Restrained, Vulnerable | p.52 |
| Encounter building (Battle Points) | p.94 |

**The gap we fill:** the SRD gives the ingredients, but not a quick answer to "they failed with Fear on this Traversal at tier 2: what does it cost?". Existing tools (Heartforge on iPad, which is closed source and paid; Foundry and Roll20 add-ons; Obsidian encounter calculators) cover Fear trackers, countdowns and encounter budgets. None has a per-scene roll log or tier-sized consequence guidance.

## Licence

DPCGL 2.0 (read in full, `srd/DPCGL_2.0_AUG_26_2026.txt`):
- **Covered:** the rules, mechanics, stat blocks and SRD 2.0 are "Public Game Content" (§1.3, §1.6). The exact rulebook text, logos and art are prohibited (§1.5).
- **Permitted Formats (§1.9):** print/digital print, streaming, podcasts, whitelisted VTTs. **A standalone web app is not listed.**
- **Private use:** private, non-commercial play with your own group is not "Sharing" (§1.8).
- **Our code licence:** no extra terms may be put on the game content (§2.2), so MIT covers our code only.
- **Attribution text:** §4.3. Show it wherever SRD numbers are shown.

**Our approach (owner's decision): public app, private numbers.**
1. **No SRD text or numbers in git.** The repo holds our code, our own wording, and a *schema* for the numbers (`data/benchmarks.schema.md`), never the values.
2. **The numbers come from two repo secrets.** They are a JSON file (`SCENE_LEDGER_DATA`) and a passphrase (`SCENE_LEDGER_PASSPHRASE`), stored as **GitHub Actions secrets**. The owner sets the passphrase themselves with `gh secret set`; it must never pass through Claude, chat, files or logs.
3. **They are encrypted at deploy time.** The deploy workflow encrypts the JSON and publishes only the encrypted file on the site, never in git. Method: WebCrypto, PBKDF2-SHA256 with a high iteration count (≥ 600k) and a random salt, then AES-256-GCM with a random IV.
4. **The app unlocks them on each device.** It asks for the passphrase once per device, decrypts in the browser and keeps the result locally. Without it, the app works with our own guidance only and shows "numbers locked" where benchmark figures would be.
5. **Rotation, or a leak:** change the passphrase secret and redeploy. The old encrypted file disappears from the site, and the old passphrase opens nothing (there's no git history to clean). To remove everything: delete the data secret and redeploy.
6. **If the secrets are missing, the build still works** (no locked data), so forks and PRs build fine.

This is a good-faith reading for a hobby project, not legal advice: encrypted data only the owner's group can open is close to the "private play" the licence allows.

---

## Building blocks

### Must-have (v1)
1. **Scene card**
   - Scene name.
   - **Consequence level** (low / typical / high), default typical. It sets the starting point of the damage cycle in the guide.
   - Scene type (Incidental → Climactic), with the SRD Fear budget for that type (locked numbers) and the Fear spent so far.
   - Context: combat, or an environment type.
   - Party tier, remembered between scenes.
2. **Roll log**
   - One tap per outcome: Crit, Success+Hope, Success+Fear, Failure+Hope, Failure+Fear, plus an optional note.
   - Per-scene counts.
   - A "with Fear" roll adds a Fear; undo is possible.
3. **Consequence guide (the core)**
   - **Opens on the outcome** just logged, filtered by outcome, context and tier.
   - **Framing:** soft move (with Hope) or hard move (with Fear).
   - **Options:**
     - Damage: tap to **cycle light → typical → harsh** within the tier's dice range (low end, middle, high end). It starts at the scene's consequence level. Shows the dice and the expected HP marked against the party's thresholds, if entered.
     - Stress, Hope loss, conditions, a countdown tick.
     - Story costs: separated, lost opportunity, new threat, raised stakes.
     - What a Fear spend looks like at this tier.
   - **Suggested consequences:** a curated list per outcome × context (combat, Exploration, Social, Traversal, Event) × severity, written by us. For example, Traversal + Failure with Fear: "the path collapses behind them: separated, and mark a Stress". This stands in for house rules.
   - **Logging:** tap an option and it goes into the scene log.
   - **Wording:** all of it is ours. Don't copy the rulebook's sentences.
4. **Tier reference**
   - Adversary and environment benchmarks per tier (locked numbers).
   - Adversary types and what each is for (in our own words).
   - Rules reminders: conditions, and damage → HP.
5. **Fear counter**
   - Range 0–cap, carried across sessions.
   - Quick + / − buttons.

6. **Countdowns (v1, owner's request)**
   - **Pick a type** when creating one:
     - standard: ticks on every action roll;
     - dynamic progress or consequence: ticks by outcome, from the locked chart;
     - loop, increasing, decreasing;
     - linked progress + consequence pair;
     - long-term: ticks on rests;
     - randomized starting value.
   - **Automatic ticking:** logged rolls advance the scene's countdowns on their own, and you can tick or undo by hand.
   - **Rules text:** the definitions go in our own words. The SRD names the types (p.91).

### Should-have (v1.x), in roadmap order
7. **Scene recap:** the log becomes a short Markdown summary to paste into session notes.
8. **Character cards (NPCs)**, the owner's idea (2026-12-03). Small cards for the people the party meets.
   - **Portrait:** an uploaded picture (kept on the device, shrunk to a small size), or a **generated SVG placeholder**: a silhouette whose shape and colours come from the name, so every NPC looks different without any art.
   - **Fields:**
     - name, profession (or role);
     - **look:** 2–3 lines;
     - **quirks:** 2–3 short traits;
     - description;
     - **Difficulty:** a baseline for actions against them, with a tier-based suggestion from the locked numbers;
     - **abilities:** a few named features (action / reaction / passive, the same shape as adversary features).
   - **Motive:** what they want, plus a "how they act" line, so they're easy to play on the spot.
   - **Attitude to the party:** hostile / wary / neutral / friendly / devoted, changed with a tap.
   - **Voice:** a speech tag ("speaks in questions", "never uses names").
   - **Secret:** a GM-only field, hidden in player views and player prints.
   - **In this scene:** add NPCs to the scene card for one-tap access. The scene recap names who was there.
   - **Make it a fight:** one tap opens the fight builder (block 9) with this NPC as the adversary.
   - **Export/import:** cards as JSON.
9. **Fight builder ("Make it a fight")**, the owner finds the adversary types confusing, so this block explains as much as it builds.
   - **"Which type is this?" helper:** a few plain questions lead to a suggested type:
     - Does it fight alone against the whole party?
     - Is it a crowd?
     - Does it lead others?
     - Does it hit hard and take a beating?
     - Does it strike from afar?
     - Does it ambush and slip away?
     - Does it buff allies or disrupt?
     - Is the challenge talking rather than fighting?
   - **Type cards in our own words:** each type gets one line on its role at the table, when to use it, and when not to, with a tiny example ("a bandit captain with four thugs = Leader + Minions").
   - **Quick stat block:** after picking the type and tier, the tier benchmarks (locked numbers) fill in Difficulty, thresholds, attack and a damage range. Light / typical / harsh still applies.
   - **Encounter budget:** add adversaries to a fight and see the Battle Points budget for the party size (formula and costs from the locked numbers). It warns when the fight is over or under budget.
   - **Hand-off:** a built fight can be dropped into the current scene.
10. **Location cards:** the NPC card format for places, with look, mood, dangers, who's there and the environment type (which links to the consequence guide's context).
11. **Spotlight tracker:** who has had the spotlight this scene, so quiet players get their moment. One tap per PC; shows who has waited longest.
12. **Story threads:** open hooks, clues and promises, carried over between sessions; link them to NPCs, locations and scenes. Mark them resolved, and the recap mentions it.
13. **Print mode (paper campaigns):** everything printable as clean, ink-light A4/Letter pages, a GM aid away from the screen too.
    - **NPC and location cards:** several per page, cut-out size, with a **player-safe version** that leaves out secrets and GM-only fields.
    - **Fight sheets:** the built stat blocks.
    - **GM reference sheet:** consequence guide, countdown types, tier reference.
    - **Scene sheet:** a blank or filled-in roll log with countdown boxes, to track on paper.
    - **How:** done with print CSS (the browser's "Save as PDF"), no PDF library. Prints that show locked numbers carry the DPCGL attribution (printed cards are a permitted format anyway).

### Parking lot
- House-rules layer: the GM's own options, stored apart from the base data, with export/import as JSON.
- Party panel: per-PC thresholds, HP and Stress, for an exact damage readout.
- Typed rolls: enter the actual dice and the app picks the outcome.
- Read-only player view showing Fear, countdowns and player-safe cards.
- E-ink display at the table (homewizard-eink know-how).
- GitHub topic `tabletop-rpg` so the project lights up on the owner's homepage once public.

---

## Technical plan

| Choice | Plan |
|---|---|
| Stack | TypeScript, Vite, no heavy framework (vanilla or a tiny one); Vitest for tests. Node: current LTS (26). |
| Pi limits | Builds and tests run on a Raspberry Pi 4 (4 GB): keep dependencies few, avoid heavy toolchains. |
| App shape | PWA, works offline; all state on the device (localStorage/IndexedDB); export/import JSON. |
| Layout | Laptop/tablet landscape first (log left, guide right); single column on phone. |
| Data | `data/guidance/*.json`: our own wording (in git). Locked numbers: a JSON file following `data/benchmarks.schema.md`, from secrets only. House rules: on the device, exportable. |
| Tests | Given/When/Then, one concept per test (outcome → options; dice range → expected HP; dynamic countdown advancement; encrypt → decrypt round trip; wrong passphrase fails cleanly). |
| CI/CD | `ci.yml`: test + build on push/PR. `deploy.yml`: on push to main, build, encrypt the data from the secrets if present, deploy to Pages. |

## Roadmap (next sessions)
1. **Scaffold:** Vite + TS + Vitest, `ci.yml`, a readme with Quick start.
2. **Domain core (pure TS, fully tested):**
   - outcomes and tiers;
   - the dice-range → light/typical/harsh and expected-HP helper;
   - the Fear counter and the scene log model;
   - countdowns: every type, with automatic ticking from rolls.
3. **Guidance data in our own words** (`data/guidance/`): suggested consequences per outcome × context × severity, plus the consequence guide logic.
4. **First visual design:** a static mockup of the main screen (laptop/tablet landscape), checked with the owner. **Then the owner makes the repo public.**
5. **UI:** scene card, roll log, consequence guide, countdowns, tier reference, Fear counter; persistence.
6. **Locked numbers:**
   - Claude writes the benchmarks JSON from `srd/` (local only, git-ignored).
   - The encrypt script and the unlock screen.
   - The owner sets both secrets (`gh secret set SCENE_LEDGER_DATA < file`, `gh secret set SCENE_LEDGER_PASSPHRASE`), then the local JSON is deleted.
7. **`deploy.yml`, first Pages deploy** (owner's go-ahead).
8. **v1.x**, in this order:
   - scene recap;
   - character cards (do the SVG placeholder portraits first, they're the fun part to get right);
   - fight builder;
   - location cards;
   - spotlight tracker;
   - story threads;
   - print mode.

   Print styles can grow along with each block; the block 13 work is making it complete and polished.
9. **Later:** the parking lot.

## Sources
- DPCGL 2.0: https://darringtonpress.com/license/ · PDF https://darringtonpress.com/wp-content/uploads/2026/08/DPCGL_2.0_AUG_26_2026.pdf
- Daggerheart SRD 2.0: https://www.daggerheart.com/srd/ · PDF https://www.daggerheart.com/wp-content/uploads/2026/08/DH_SRD_2_2026_08_25.pdf
- Existing tools: Heartforge (App Store id6749210068), Foundryborne/daggerheart (GitHub), Foundry fear/countdown modules, Roll20 "Hope and Fear Trackers and Countdown Clocks", DaggerForge and daggerheart-tracker (Obsidian).
