# Scene Ledger: working rules for Claude

Start every session by reading `docs/idea-board.md`: it holds the decisions, the open questions and the roadmap. Keep it up to date when something is decided or done.

## Hard rules (licence)
- **Never commit Daggerheart SRD/rulebook text or numbers.** That includes benchmark values, the Fear budget table, the dynamic countdown chart and copied sentences. Our guidance is written in our own words. Numbers only exist in the `SCENE_LEDGER_DATA` and `SCENE_LEDGER_TYPES` secrets (the typical stat blocks per type, made by `scripts/derive-type-benchmarks.ts`; it prints counts, never values), and while being written, in a git-ignored `*.local.json` that is deleted afterwards.
- **The passphrase is the owner's alone.** Never ask for it, print it, log it, or put it in files, commits, tests or chat. The owner sets it with `gh secret set SCENE_LEDGER_PASSPHRASE`. Tests use a dummy passphrase and dummy numbers.
- `srd/` (git-ignored) holds the SRD 2.0 and DPCGL 2.0 PDFs plus extracted text, for reference. If it's missing, re-download from the URLs in the idea board.
- Show the DPCGL attribution (README) wherever unlocked SRD numbers are shown. Don't use "Daggerheart" in the app title; "compatible with Daggerheart" is fine.

## Engineering
- KISS and SOLID. Tests in Given/When/Then style, one concept per test. Node: current LTS.
- This runs on a Raspberry Pi 4 (4 GB): few dependencies, no heavy frameworks, no parallel heavy builds.
- Portraits follow the design language in `docs/portraits.md` (canvas, layers, colours, state, adding an ancestry).
- Keep the domain logic (outcomes, tiers, dice → expected HP, countdowns, Fear) as pure TypeScript with tests, separate from the UI.

## Git
- The repo is public (since 2026-12-03). Never commit anything the licence rules above forbid: it would be published at once.
- `main` is protected by the ruleset "Protect main": no direct pushes, a PR with a passing `test-and-build` check is required, and force-pushes and deletion are blocked.
- **The PR that finishes a roadmap item updates the roadmap in the same PR:** tick it in the README's Roadmap and mark it done in `docs/idea-board.md` (strike it through, with the date and what's left out). In a stack, the PR that completes the item does it. Small items that aren't on the list need no roadmap change. Never mark something done in a separate PR afterwards.
- Work on a feature branch and open a PR when a step of the roadmap is done (or a small piece of one). The owner merges, or tells Claude to. Ask before anything else that publishes (settings, secrets, topics).
- No global git identity on this Pi: commit with `-c user.name=RoyC1989 -c user.email=36842835+RoyC1989@users.noreply.github.com`.
