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
| Open source | Yes, from the start: MIT for our code. The repo went public on 2026-12-03, after the first visual design. |
| Hosting | Static web app on GitHub Pages, deployed by GitHub Actions. A Pages site from a private repo needs a paid plan, so the repo goes public before the first deploy. |
| Rules numbers | **Public app, encrypted numbers, added at deploy time** (see "Licence"). No email to Darrington Press. |
| Name | "Scene Ledger" for now. "Daggerheart" may not be in the title (DPCGL §2.5); "Compatible with Daggerheart" in the description is fine. |
| Countdowns | **In v1**, with every SRD countdown type to pick from (block 6). |
| Damage control | **Cycle light → typical → harsh, default typical.** A scene-level "consequence level" sets the default for the whole scene (low- or high-consequence fight); each suggestion can still be cycled on its own. |
| House rules | The owner has none. Ship **suggested consequences** in our own words instead. A house-rules editor moves to the parking lot. |
| Going public | As soon as there is a **first visual design** worth showing (roadmap step 4), before the first Pages deploy. |
| Look (2026-12-03) | Part of the royc1989.github.io family, served at `/scene-ledger/`: the homepage's starry night sky, frosted glass panels, one accent colour of its own (teal) and one drawn backdrop (a gold Hope d12 and a violet Fear d12), like RoverBook's Mars. Gold and violet mean only Hope and Fear. **Click rule:** everything clickable is teal or sits in a teal outline and lifts on hover; plain text is never clickable. Keep the Table view calm: details open on tap, not all at once. |
| Portraits (2026-12-03) | Placeholder portraits are silhouettes by ancestry (human, elf, dwarf, orc, goblin to start; more later), with face and ears a shade lighter than hair and beard. The name picks the colours and a variant (hair, helmet, hood). The PC in the spotlight gets a warm beam of light on the portrait. Sampler: `docs/mockups/portraits.html`. |
| NPC portraits (2026-12-06) | NPCs and adversaries use the PC silhouettes (an ancestry, or a hooded stranger). The backdrop colour is the **attitude to the party**, five levels: hostile, wary, neutral, friendly, devoted (not good/evil alignment; whether someone is evil goes in the GM-only secret). The threat type shows as the token's frame, size and a small badge; townsfolk have no type. Mockup `docs/mockups/npcs.html`, approved by the owner (2026-12-06): the badges help tell the types apart; the number of types is Daggerheart's, not ours to cut. |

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

6b. **Party tokens (player cards)**, the owner's idea (2026-12-03). A small card per PC, shown as a strip on the table screen.
   - **Who they are:** name, class/subclass, and a portrait (the same generated SVG placeholder as NPC cards, or an upload).
   - **Health:** HP slots marked vs total, Stress marked vs total, Hope, armor slots used; one tap to mark or clear.
   - **Defence:** Evasion and damage thresholds (Major/Severe). The consequence guide then shows the exact HP a damage roll would cost **this** PC, not an estimate.
   - **Conditions:** Hidden / Restrained / Vulnerable badges.
   - **Spotlight:** Daggerheart has no initiative, so "when do they go" means the spotlight. Each token shows a spotlight tick for this scene and how long it has waited. This makes the spotlight tracker (block 11) part of v1.
   - **Mirror only:** the GM's copy of what players track themselves; quick to correct, never authoritative.

### Should-have (v1.x), in roadmap order
7. **Scene recap** (widened by the owner, 2026-12-04): finished scenes are kept, and any scene (current or past) or a whole session can be recapped later.
   - **History:** starting the next scene files the finished one in the campaign: its session, start state, log, the party as it was at the end, and when it ended. A scene where nothing was logged isn't kept. Starting a new session mid-scene keeps the part so far under the old session, and the scene goes on.
   - **Recap:** a short Markdown summary built from the log: the scene and its settings, rolls by outcome, consequences and notes, Fear gained and spent (against the budget when unlocked), countdowns that reached 0, and who was there with their HP, Stress, Hope and conditions at the end.
   - **Session recap:** every scene of a session in one piece, to paste into session notes after a game night.
   - **Recap view:** sessions newest first, each with its scenes; open one to read its recap and log, "Copy as Markdown", a short GM note per scene, delete a scene.
   - **Later:** a print version (print mode), NPCs present (character cards) and threads opened or resolved (story threads). Who had the spotlight during the scene waits for the spotlight tracker; until then the recap only knows the party at the end.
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
11. **Spotlight tracker:** moved into v1 as part of the party tokens (block 6b). In v1.x: a per-session overview of spotlight time.
12. **Story threads:** open hooks, clues and promises, carried over between sessions; link them to NPCs, locations and scenes. Mark them resolved, and the recap mentions it.
13. **Print mode (paper campaigns):** everything printable as clean, ink-light A4/Letter pages, a GM aid away from the screen too.
    - **NPC and location cards:** several per page, cut-out size, with a **player-safe version** that leaves out secrets and GM-only fields.
    - **Fight sheets:** the built stat blocks.
    - **GM reference sheet:** consequence guide, countdown types, tier reference.
    - **Scene sheet:** a blank or filled-in roll log with countdown boxes, to track on paper.
    - **How:** done with print CSS (the browser's "Save as PDF"), no PDF library. Prints that show locked numbers carry the DPCGL attribution (printed cards are a permitted format anyway).

### Parking lot
- **Scene prompt generator (local LLM, owner's idea 2026-12-03).** The app writes a prompt; the GM runs it in their own local LLM, outside the app; the app imports the JSON answer.
  - **The prompt** is built from what the campaign already holds: tier, party (names, ancestries, classes), the place, NPCs in play, open story threads, the desired scene type and context, plus a free-text wish ("a tense river crossing with a betrayal").
  - **It asks for JSON** with a schema we publish (for example scene name, context, scene type, a short set-up, 2–3 NPCs in the NPC card shape, a location card, suggested countdowns, hooks). The prompt includes the schema and one small example.
  - **Import:** paste or load the JSON; the app validates it against the schema, shows a preview and lets the GM keep or drop each part before it lands in the campaign.
  - **No AI calls from the app:** no API keys, no server; the copy-paste step is the human in the loop.
  - **Licence:** the prompt never includes SRD text or locked numbers; numbers stay with the app's own tier data.
- House-rules layer: the GM's own options, stored apart from the base data, with export/import as JSON.
- Typed rolls: enter the actual dice and the app picks the outcome.
- Read-only player view showing Fear, countdowns and player-safe cards.
- Campaign sync: a file in a cloud folder, or a private gist.
- E-ink display at the table (homewizard-eink know-how).
- GitHub topic `tabletop-rpg` so the project lights up on the owner's homepage once public.

---

## Technical plan

| Choice | Plan |
|---|---|
| Stack | TypeScript, Vite, no heavy framework (vanilla or a tiny one); Vitest for tests. Node: current LTS (26). |
| Pi limits | Builds and tests run on a Raspberry Pi 4 (4 GB): keep dependencies few, avoid heavy toolchains. |
| App shape | **One app, one campaign at a time**, PWA, works offline. See "App structure" below. |
| Saving | See "Where the save lives" below. |
| Layout | Laptop/tablet landscape first (log left, guide right); single column on phone. |
| Data | `data/guidance/*.json`: our own wording (in git). Locked numbers: a JSON file following `data/benchmarks.schema.md`, from secrets only. House rules: on the device, exportable. |
| Tests | Given/When/Then, one concept per test (outcome → options; dice range → expected HP; dynamic countdown advancement; encrypt → decrypt round trip; wrong passphrase fails cleanly). |
| CI/CD | `ci.yml`: test + build on push/PR. `deploy.yml`: on push to main, build, encrypt the data from the secrets if present (step 7), publish to the `gh-pages` branch root. `preview.yml`: per PR, build without secrets into `gh-pages` under `preview/<branch>/`, comment the link, remove it when the PR closes. |

## App structure (one app, switchable parts)

- **Campaign:** the top-level save. It holds the party, NPCs, locations, fights, threads, scenes and the Fear count. You can have several campaigns and switch between them, one active at a time.
- **Navigation:** a slim side bar (a bottom bar on phone) with these views:
  - **Table (home):** the current scene. Scene card and countdowns at the top, party token strip, roll log on the left, consequence guide on the right, Fear always visible.
  - **Cast:** NPC cards.
  - **Places:** location cards.
  - **Fights:** the fight builder.
  - **Threads:** story threads.
  - **Reference:** tiers, types, conditions.
  - **Print:** choose what to print.
- **Modules:** each view is its own module folder (`src/modules/<name>/`), with its view, state slice and print styles. Modules register themselves in one list. Adding, removing or reordering a feature means editing that list, and nothing else changes.
- **Domain core:** `src/core/` holds pure, tested TypeScript (outcomes, tiers, dice, countdowns, Fear, spotlight) and doesn't depend on the UI.
- **Routing and UI:** hash routing (`#/table`, `#/cast/…`), so it works on GitHub Pages without a server. **Decided in step 1: no UI framework** (plain TypeScript and DOM). Revisit only if the views in step 5 get painful without one.

## Where the save lives

- **Storage:** in the browser, on each device (IndexedDB). No server and no account, so it's private by default.
- **No automatic sync:** the laptop and the tablet each have their own copy. To move or back up a campaign, use **Export campaign** (one JSON file) and **Import** on the other device.
- **Risk:** browsers can clear site data. Safari especially deletes it for a website that isn't used for 7 days.
  - Ask for persistent storage (`navigator.storage.persist()`).
  - Encourage "Add to Home Screen" on the tablet: an installed app keeps its data.
  - Show a gentle reminder when the last export is getting old.
- **Later (parking lot):** sync through a file in a cloud folder the GM already uses, or a private GitHub gist.

## Roadmap (next sessions)
The short checklist of what's done and what's next is the **Roadmap in the README**. This section holds the details. The PR that finishes an item ticks it there and marks it done here, in the same PR (see the repo's CLAUDE.md).

**QOL pass (2026-12-04):** a review of the existing views as a GM would use them on a game night, plus screenshots at laptop and tablet width. Six stacked PRs, one commit per item so any item can be reverted on its own. The owner reviews the preview of the top PR, then they are merged in order. **Status:** done; PRs #20–#25 were merged and went live on 2026-12-05, and the owner checked the app. The owner will test offline on the iPad later. Moved while building: the next-scene form with an empty name came with the Next scene button (PR 2). Not done: keeping the guide in view while scrolling; with the countdowns under it, it already sits next to the roll buttons. Offline still needs a check on a real device: open the site once online, then again in airplane mode.
1. **Safety** (`qol-safety`): an "Undo" bar after starting the next scene or session, removing a PC, deleting a scene or a campaign (instead of OK/Cancel popups); import asks before replacing a newer copy of the same campaign; tap a log line to edit its text or delete it; recap notes save when you leave the field.
2. **Layout** (`qol-layout`): on a portrait tablet the guide comes right under the roll buttons; on a laptop the countdowns move under the guide and the guide stays in view; a compact party strip; small "Edit" and "Next scene" buttons by the scene title; Hope on the tokens; a countdown that goes off on the next roll is highlighted; small fixes (cut-off log and placeholder, the d12 behind the guide's text, the scene still going on opens in Recap).
3. **Table flow** (`qol-table-flow`): Enter in the note field logs a note without a roll; the PC in the spotlight is named in the note; a roll with Hope gives them a Hope, and a Critical also clears a Stress (owner, 2026-12-04; undo puts both back); a next-scene form with an empty name; Undo says what it undoes; keyboard keys on a laptop; type a Fear value.
4. **Guide** (`qol-guide`): 5–6 suggestions per outcome × context × severity instead of 2 (our own words), 2 shown with "Other ideas"; edit a suggestion before logging it; a first-run checklist on a new campaign.
5. **Wrap-up and device** (`qol-wrap-up`): "Wrap up session" in Recap (copy the session recap, offer an export, start the next session); keep the screen on; tabs only for views that work; a warning when the app is open in a second tab.
6. **Offline** (`qol-offline`): a web app manifest, icons and a small hand-written service worker (no plugin). It leaves `/preview/` alone, previews don't register one, and a self-removing worker is ready in case it ever misbehaves.
- **Not now:** "Mark on Mira" from the guide, and armor, Evasion and class on the PC card: the owner isn't sure of the benefit.

**Good to know:** previews live on the same origin as the main site (`royc1989.github.io`), so they share the save in IndexedDB. Trying a preview can change the campaign the main site opens; export first if it matters. Steps 1–4 are merged, the repo is public and `main` is protected, so every change goes through a PR with a green CI check.

1. ~~**Scaffold:** Vite + TS + Vitest, `ci.yml`, a readme with Quick start.~~ Done (2026-12-03).
2. ~~**Domain core (pure TS, fully tested):**~~ Done (2026-12-03), in `src/core/`. Notes:
   - The damage → HP rule (HP marked below Major / at Major / at Severe) is an SRD number too, so it's in the locked data (`damageToHp`), not in the code.
   - Without the locked chart, dynamic countdowns don't move by themselves; you tick them by hand.
   - The table state is a list of events played back in order, so undo just drops the last event.
   - "Typical" damage is a dice expression halfway between the tier's low and high dice.
   - outcomes and tiers;
   - the dice-range → light/typical/harsh and expected-HP helper;
   - the Fear counter and the scene log model;
   - countdowns: every type, with automatic ticking from rolls.
3. ~~**Guidance data in our own words** (`data/guidance/`): suggested consequences per outcome × context × severity, plus the consequence guide logic.~~ Done (2026-12-03). Notes:
   - Two suggestions per context × outcome × severity, plus openings for a critical or a success with Hope, and Fear ideas per tier. A test keeps digits out of the guidance, so no rules numbers slip in.
   - The guide logic is `buildGuide` in `src/core/guide.ts`. Social scenes offer no damage roll, and "separated" is only offered on a failure with Fear.
4. ~~**First visual design:** a static mockup of the main screen, checked with the owner.~~ Done (2026-12-03), in `docs/mockups/`:
   - `table.html`: the Table view in the house style (see "Look" and "Portraits" under Decided). A switch in the corner shows it locked or unlocked. All numbers in it are made-up samples, checked against the SRD text.
   - `portraits.html` + `portraits.js`: the ancestry silhouettes, all variants side by side.
   - The owner will give finer feedback on the live app, so the mockup is a starting point, not a spec.
   - ~~**Then the repo goes public**, and right after that a ruleset on `main`.~~ Done (2026-12-03): the repo is public, and the ruleset "Protect main" is active:
     - a pull request is required, with no required approvals, because the owner can't approve their own PRs;
     - the CI check (`test-and-build`) must pass;
     - force-pushes and deleting `main` are blocked.
5. ~~**Pages deploy with PR previews.**~~ Done (2026-12-03). The owner decided (2026-12-03) to deploy *before* building the UI: feedback is easier on something you can click.
   - **Main site:** on push to `main`, build and publish to `royc1989.github.io/scene-ledger/` Vite keeps `base: './'` (relative paths), so the same build works at the root and in any preview folder.
   - **Previews:** every PR gets its own copy at `/scene-ledger/preview/<branch>/`, with the link posted as a PR comment. Closing or merging the PR removes it.
   - **How:** Pages serves one site per repo, so both workflows publish into folders of a `gh-pages` branch (Pages source: "Deploy from a branch", `gh-pages` / root). Use one concurrency group so two publishes never race. Keep it to `actions/checkout` and plain `git` commands, no third-party actions unless they really save work.
   - **Previews never get locked data**; they always show the locked view. Only the main deploy will encrypt the numbers (step 7).
   - **Until the app exists**, the build also copies `docs/mockups/` to `/scene-ledger/mockups/`, so the owner can click through the mockup on a tablet.
   - The build must keep working without any secrets (forks, PRs).
   - **Built (2026-12-03):** `deploy.yml`, `preview.yml` and `scripts/publish-pages.sh` (one script both use; the main site never touches `preview/`). `npm run build:pages` = build + copy the mockups. Concurrency: `pages-deploy` for main, one `preview-<branch>` group per PR; `publish-pages.sh` retries when two publishes push at once. (A single shared group lost the last deploy on 2026-12-03: GitHub keeps only one waiting run per group, so quick merges let preview removals push the deploy out.)
   - **Live (2026-12-03):** Pages serves `gh-pages` / root. Merging PR #7 published the main site and removed its preview, as designed.
   - **Later (step 6, PWA):** a service worker at `/scene-ledger/` would also control the previews under it. Register it only on the main site, or scope it so previews stay out.
   - Once the site is live: add the GitHub topic `tabletop-rpg` and a homepage URL to the repo, so it shows up on the owner's homepage (royc1989.github.io picks projects up by topic).
6. **UI:** app shell with navigation, Table view (scene card, roll log, consequence guide, countdowns, party tokens, Fear), Reference view; campaign save in IndexedDB plus export/import.
   - Follow the mockup and the "Look" / "Portraits" decisions; port `docs/mockups/portraits.js` into `src/` with tests.
   - Build it in small PRs, each with a preview link for the owner to try:
     - ~~6a app shell~~ (PR #8, merged) — **app shell** (house style in `src/styles.css`, top bar with tabs, hash router, module list in `src/modules/index.ts`, placeholder views; on a phone the tabs move to a bottom bar);
     - 6b **campaign save**: `src/campaign/` (pure `campaign.ts` with tests, a thin IndexedDB `store.ts`, `active.ts` for the open campaign). A Campaign view (from the name in the top bar) renames, starts the next session, switches, creates, deletes, exports and imports. "Back up" shows in the bar after 7 days without an export. If the browser won't let us save (some private windows), the campaign lives in memory and the bar says "Not saving". The save held the current scene only; scene history came with the recap (step 8, save format version 3);
     - 6c **Table view** (`src/modules/table/`): scene line with an "Edit scene / next scene" panel, the Fear pool (− / +, spent this scene), an optional note per roll, the five outcome buttons with counts, undo, the log (newest first), and the consequence guide for the last roll: how hard (starts at the scene's stakes), ready-made suggestions and more kinds of cost to log with one tap, damage (shows "Locked" until step 7) and a Fear idea. The severity pick and the half-typed note are screen-only, not saved;
     - 6d **countdowns** (Table view, left column): every kind, loops, a linked "race" pair, random start with dice (e.g. 1d6), tick / wind back / remove, and a Rest button for long-term ones. A countdown that reaches 0 lights up, and the log names it. Progress and consequence countdowns are ticked by hand until the chart unlocks (step 7);
     - 6e **party tokens and portraits**: PCs live in the campaign (save format version 2; older saves and exports are upgraded). A token strip on the Table view (HP and Stress meters, conditions, the spotlight beam); tapping a portrait moves the spotlight straight away (it happens often), tapping the rest of the token opens its card: HP / Stress / Hope steppers, conditions (Hidden, Restrained, Vulnerable, or typed), spotlight, edit, remove. All maximums and thresholds come from the character sheet: no rules numbers in the code. Portraits ported to `src/ui/portraits.ts` with tests. The guide already receives the party's thresholds, so per-PC HP shows once the numbers unlock. "Rolls since last spotlight" waits for the spotlight tracker (v1.x);
     - 6f **Reference view**: roll results, kinds of cost, adversary types (explained plainly, with a tip for using each), conditions, countdowns and tiers, all in our own words (`data/guidance/reference.json`, covered by the no-digits test, and checked for no six-word overlap with the SRD text). A first print style (ink on white, no chrome) comes with it.
7. **Locked numbers:**
   - ~~Claude writes the benchmarks JSON from `srd/` (local only, git-ignored).~~ Done: `data/benchmarks.local.json`, checked by the same validator the deploy uses.
   - ~~The encrypt script, the unlock screen, and the encrypt step in the main deploy.~~ Done (2026-12-03):
     - `scripts/encrypt-locked.ts` (run by Node directly): validates the JSON against the schema, then writes `dist/locked.json` (PBKDF2-SHA256, 600k rounds → AES-256-GCM, fresh salt and iv each deploy). Without both secrets it skips; errors name fields, never values.
     - `src/locked/`: the app fetches `locked.json`; the Campaigns view has a "Rules numbers" panel to unlock or lock again. The device keeps a non-extractable key (with the salt it fits), never the passphrase. A new passphrase or salt simply asks again.
     - Once unlocked: Fear cap and budget per scene type, damage dice with expected HP per PC, the dynamic countdown chart, and a tier table in Reference. The DPCGL attribution shows at the foot of every view while unlocked.
   - ~~The owner sets both secrets~~ Done (2026-12-04), unlocking confirmed. (`gh secret set SCENE_LEDGER_DATA < data/benchmarks.local.json`, `gh secret set SCENE_LEDGER_PASSPHRASE`, at least 12 characters), redeploys (`gh workflow run deploy.yml`), unlocks on each device, then deletes the local JSON.
8. **v1.x**, in this order:
   - ~~**steady party strip**~~ Done (2026-12-04) (owner's request, 2026-12-04): spotlighting a PC or toggling a condition changes a token's height, and opening a card inserts it below the strip, so everything under it jumps. Fix both:
     - tokens get a fixed height: the spotlight shows by the beam and gold ring only (the "in the spotlight" line goes; it stays in the label for screen readers), and conditions sit in one reserved line that is always there, cut off with "…" when long (full list in the card and the tooltip);
     - the PC card opens as a modal (the browser's own `<dialog>`, no library): nothing on the page moves, clicking outside or Esc closes it, and on phones it slides up from the bottom. Edit and Add PC use the same dialog;
   - ~~**scene recap**~~ Done (2026-12-04, PRs #18 and #19) (building block 7, widened 2026-12-04), in two PRs:
     - **scene history:** finished scenes are kept in the campaign (save format version 3; older saves and exports get an empty history), so nothing more gets lost. The Campaign view shows how many are kept;
     - **recap view:** the recap built from the log (`src/modules/recap/model.ts`, pure with tests), a Recap tab next to Table with sessions newest first (the one being played starts open), copy a scene or a whole session as Markdown (where the browser blocks copying, the text is shown to copy by hand), a GM note per past scene, delete a past scene;
   - **portraits show the PC's state** (owner, 2026-12-04): Done in the steady strip PR. HP drains the colour (grey when all is marked), Stress shades the edges, Hope is gold sparks; the spotlight beam comes from the upper left and sways like a hand-held lamp. The portrait design language is in `docs/portraits.md`: follow it for every change. HP and Stress show as boxes like the sheet's slots (filled = marked, the last empty one glows red as a warning), not bars; Hope as gold diamonds, since it's a resource;
   - ~~**character cards**~~ Done (2026-12-07, PRs #28–#32): live. ~~Portraits for the other ancestries~~ Done (2026-12-06): all 18 Core Set ancestries have a silhouette (the five common ones first in the picker, then the rest alphabetically).
     1. **NPC portraits** (`npc-portraits`): the mockup's design in `src/ui/` (attitude backdrops, frames and badges by threat type, broad Bruiser, three-figure Horde, hooded stranger, a chosen look). PC portraits share the drawing code and come out unchanged.
     2. **Cast view** (`npc-cards`): a Cast tab with a card per NPC (look, quirks, wants, how they act, voice, notes, GM-only secret), attitude chips, Another look, Remove with undo. Save format version 4.
     3. **In this scene** (`npc-scene`): NPCs join and leave the current scene (scene events: logged, undoable, and the recap says who was there); someone new can be added by name straight from the table.
     4. **Make it a fight** (`npc-fight`): type, HP and Stress maximums (or a group size for minions) and an optional Difficulty, typed from the GM's own stat block; HP and Stress steppers, minions counted down.
     Not done yet: Difficulty suggestions and abilities (they come with the fight builder, which uses the locked numbers); exporting cards on their own (the campaign export already holds them); the later ancestries outside the Core Set; a creature silhouette set for beasts and monsters;
   - ~~**fight builder**~~ Done (2026-12-07, block 9), in parts:
     1. ~~**Which type is this? and type cards**~~ Done (2026-12-07, `fight-type-helper`): every type in Reference has "Not a good fit when" and an example; the NPC fight form has a "Not sure? Which type is this?" helper, one plain question at a time (`src/campaign/type-helper.ts`), the first yes decides, all no means Standard. It is screen-only: nothing is saved until the GM makes the fight.
     2. ~~**Quick stat block**~~ Done (2026-12-07, `fight-stat-block`), the owner's request: the fight form has a tier (starting at the scene's) and, while unlocked, picking a type or tier fills in HP, Stress, Difficulty, attack, damage and thresholds. The card shows the stat line and what a hit marks on each PC. The numbers per type are the middle values of the SRD's own stat blocks per tier and type (`scripts/derive-fight-numbers.ts`, a second secret `SCENE_LEDGER_FIGHTS`); without it, or for a type the SRD has no example of at that tier (a Tier 1 Support), the tier's general numbers fill in everything but HP and Stress. Left out: abilities and features (they're the GM's own); a damage roller.
     3. ~~**Fights view and encounter budget**~~ Done (2026-12-07, `fight-budget`): a Fights tab (save format version 5: `encounters` in the campaign). A fight has a name, a tier, how many PCs (the party by default) and three choices (easier, harder, extra damage). Adversaries come from the Cast (NPCs with a fight) or are made on the spot: several of a kind get a number each, Minions are one group, and the stat block fills in from the tier while unlocked. While the budget numbers are unlocked, the fight shows its budget, what each adversary costs, the adjustments that apply (some automatically: many Solos, someone from a lower tier, no heavy types) and what still fits. The budget rules join the second secret, renamed `SCENE_LEDGER_FIGHTS`.
     4. ~~**Hand-off**~~ Done (2026-12-07, same PR): "Bring into this scene" (everyone joins, one Undo) or "Start as the next scene" (a combat scene named after the fight, at its tier).
     Left out: the "which type?" helper inside the new adversary form (it's on every card); copying a fight; printing fight sheets (print mode).
   - **location cards** (block 10), in parts:
     1. ~~**Places view**~~ Done (2026-12-07, `places-tab`): a Places tab (save format version 6: `places` in the campaign) with a card per place: name, what it's like, mood, dangers, notes, a GM-only secret, and the usual kind of scene (exploration, social, traversal or event). Each place gets a generated landscape by terrain (town, forest, hills, mountains, coast, swamp, cave, ruins, indoors), varied by the name; the rules are in `docs/portraits.md`.
     2. ~~**Who's there**~~ Done (2026-12-08, `places-people`): an NPC can be usually at one place (`placeId`, optional, so no new save format). The place card shows who's there (a tap opens their card in the Cast), takes someone off, or brings someone from the Cast (someone usually elsewhere moves). The NPC form has "Usually at" once there are places, and the NPC card links to the place.
     3. ~~**At the table**~~ Done (2026-12-08, `places-table`): the scene form (edit and next) has a Place; picking one sets the kind of scene to the place's usual one, and a next scene without a name takes the place's name. The scene keeps the place's id and its name as it was then (`scene.place`; `null` when taken away, so the change survives an export). The Table shows the place's picture by the scene name (a tap opens its card), the summary line and the recap start "At …", the log says "Now at …", and the "Who comes into the scene?" picker lists the people usually there first, with "Bring them all in".
     4. **Fights and places:** a fight can be set at a place, and "Start as the next scene" goes there. Finishes the block.
   - spotlight tracker; also **spotlighting NPCs** (owner, 2026-12-07): tap an NPC in "In this scene" when the GM spotlights them, a beam on their token like the PCs', the log names them, and during a fight it shows which adversaries haven't acted yet;
   - story threads;
   - print mode.

   Print styles can grow along with each block; the print mode step (building block 13) makes them complete and polished.
9. **Later:** the parking lot.

## Sources
- DPCGL 2.0: https://darringtonpress.com/license/ · PDF https://darringtonpress.com/wp-content/uploads/2026/08/DPCGL_2.0_AUG_26_2026.pdf
- Daggerheart SRD 2.0: https://www.daggerheart.com/srd/ · PDF https://www.daggerheart.com/wp-content/uploads/2026/08/DH_SRD_2_2026_08_25.pdf
- Existing tools: Heartforge (App Store id6749210068), Foundryborne/daggerheart (GitHub), Foundry fear/countdown modules, Roll20 "Hope and Fear Trackers and Countdown Clocks", DaggerForge and daggerheart-tracker (Obsidian).
