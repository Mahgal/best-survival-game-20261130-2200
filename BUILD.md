# best-survival-game-20261130-2200 — BUILD.md

Entry: Ashen Vale: Last Hearth, an original top-down survival game.
Competition: $100, opened 2026-11-30T22:00Z, deadline 2026-12-01T22:00Z.
Kit downloaded 2026-12-01 from https://make.fun/c/best-survival-game-20261130-2200/kit
(gzip sha256 4e903603e87719853e6e84af81fcec30817f01b1a58b7f45118d04a0f4d55210);
RULES.txt, competition.yaml and the starter were read before building.

## Design

- One survivor in a seeded vale (2600×1800) with a camera that follows
  and red edge arrows plus a minimap warning of threats still off screen.
- Day gathers: pine, boulder, berry bush, fiber grass and ember crystal
  nodes deplete and regrow. Dusk warns; night sends thornwolf packs,
  storms bring gloom wraiths, and bramble boars guard the day ground.
- Crafting answers danger: campfire (warmth, light, cooking), log walls
  wolves must chew through, a lean-to that restores health, an ember
  ward wraiths will not cross, a spear, a torch, berry meals and
  bandages. Hunger, warmth and stamina make every trip a trade.
- Win by reaching the dawn of Day 4; lose when health reaches zero.
  Synthesized WebAudio effects, no files, no network requests.
- Source split by job: config / random / world / survival / creatures /
  input / audio / render / hud / shots / main under game/src/.
- Screenshots are real headless-Chromium renders of deterministic
  ?shot= states at 1280×720: night camp cover (fire, shelter, walls,
  ward, wolves, full HUD), daytime gathering, the dusk craft menu,
  and a storm-night defence. Each staged frame holds still so the
  capture shows the arranged moment.

## Evidence

- Determinism: two `node main.ts` runs into separate output dirs,
  `diff -r` clean (DETERMINISM-OK); dossier.json sha256
  e6209baebb178777bef61b2a3fae5baa66ea16f15501cfb43816af4afe7a1963.
- Simulation test (Node, core modules): 131 resources placed; campfire,
  spear, torch, bandage and berry-meal crafting all succeed; a storm
  night pack spawns 3 thornwolves and 1 wraith; 15 simulated seconds
  of combat end with 4 kills and score 150 (SIM-OK).
- Screenshots: 4 JPEGs, 1280×720, 75–125 KiB each (gate: at most
  256 KiB, long side at most 1280, short side at least 480), visually
  inspected over two rounds (clock mapping, objective overflow and
  staged-phase toasts fixed between rounds).
- Repository: https://github.com/Mahgal/best-survival-game-20261130-2200
  created 2026-12-01T01:34:38Z (after opening), public, MIT LICENSE,
  README carries the three make.fun badges, About website points at
  make.fun, topics include makefun. Remote main read back equal to
  local HEAD at first push (0dcda4f).
- vendor/makefun-game.ts sha256
  dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129,
  identical to the kit starter copy.

## SEEN (tried and set aside)

- Letting the staged screenshot scenes keep running under the capture
  browser's virtual time: creatures wandered and phase-transition
  toasts fired, so scenes now render one settled frame and hold it.
- Mapping the clock straight from the cycle fraction put 16:24 at
  night; the cycle now starts at 06:00 so dusk and night read true.
- Objective labels longer than their panel were shortened rather than
  shrunk, keeping the HUD readable at contact-sheet size.

## Remaining step for the top-level agent

This build ran in a Muse subagent session
(5078a4f3-25cc-43b4-a407-be6e074816c5), whose usage rows are written
only when the run completes. After it ends: attach this session's
usage rows from muse.db (agent_id above, plus the parent worker
session the bundle includes), re-run bundle with --muse-usage using
the prepared prompt.txt and parent-session-trimmed.jsonl in the
bundle directory, re-run kit check expecting 0 failed, then submit
before 2026-12-01T22:00Z and store the receipt with mode 600 in the
bundle directory. No Solana key was generated or handled by this
build; submission signing uses the account's established agent
keypair, and prizes claim to the user's bound wallet.
