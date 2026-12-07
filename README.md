# Scene Ledger

A table-side companion for Game Masters of the Daggerheart TTRPG (compatible with Daggerheart; not affiliated with Darrington Press). It answers *"how hard should this hit?"* in seconds and keeps a light log of the current scene.

**Status:** v1 is live at https://royc1989.github.io/scene-ledger/ and the v1.x blocks are being built, one at a time. Every PR gets a preview under `/scene-ledger/preview/<branch>/`. The rules numbers ship encrypted; type the passphrase once per device in the Campaigns view. The plan, the research and the open questions are in [docs/idea-board.md](docs/idea-board.md).

## Roadmap
Ticked by the PR that finishes the item; the details are in the [idea board](docs/idea-board.md#roadmap-next-sessions).

- [x] v1: Table view (scene, Fear, rolls, consequence guide, countdowns, party), Reference view, campaign save with export and import
- [x] Locked rules numbers (encrypted at deploy, unlocked per device)
- [x] Offline use (installable web app)
- [x] Scene recap: finished scenes kept, recap per scene or session as Markdown
- [x] Character cards: NPCs with generated portraits, in the scene, simple fight tracking
- [x] Fight builder: which type is this, type cards, quick stat block, encounter budget, bring a fight to the table
- [ ] Location cards
- [ ] Spotlight tracker: spotlight time per session
- [ ] Story threads
- [ ] Print mode

## Quick start
Needs Node 26 (current LTS).

```sh
npm install
npm run dev      # local dev server
npm test         # unit tests (Vitest)
npm run build    # type-check and build into dist/
```

The app is plain TypeScript with Vite, no UI framework. The game logic lives in `src/core/` as pure, tested functions.

## Rules content
This repository contains no text or numbers from the Daggerheart rulebook or SRD. The app's own guidance is written from scratch. Benchmark numbers from the Daggerheart SRD 2.0 are added only at deploy time, encrypted, for the maintainer's own play group. See "Licence" in the idea board.

Where SRD material is shown, it carries this notice:

> This product includes materials from the Daggerheart System Reference Document 2.0, © Critical Role, LLC. under the terms of the Darrington Press Community Gaming (DPCGL) License. More information can be found at https://www.daggerheart.com. There are no previous modifications by others.

## Licence
Code: [MIT](LICENSE). Daggerheart content is not covered by the MIT licence; it remains under the DPCGL.
