---
name: "Metaphor: ReFantazio accessibility mod"
summary: >-
  Makes Metaphor: ReFantazio playable blind, by ear: dialogue, battles and the field spoken, with menus in progress.
description: >-
  Makes Metaphor: ReFantazio playable blind: dialogue, battles, the field and (in progress) menus are spoken through the player's screen reader, with spatial sound cues to find the way. The game has no screen-reader support and an undocumented engine, so every hook is found by reverse engineering, pinned to a game build and signature-checked before it patches. Seven pre-releases so far (21 November to 3 December 2026); as of 5 December 2026, 33 ADRs, over 5,000 test methods and 181 architecture tests.
status: in-progress
statusLabel: Pre-release · 7 builds
stack: [C# / .NET 9, Reloaded-II hooks, Ghidra, xUnit + Stryker.NET, GitHub Actions merge queue, Claude Code multi-agent, NVDA screen reader]
repoUrl: https://github.com/Sour-Dev-Home/metaphor-accessibility
emphasis: secondary
order: 2
cover:
  src: /covers/metaphor-refantazio.webp
---

## In short

A mod that makes Metaphor: ReFantazio playable blind, by ear. It hooks the game's text functions and speaks dialogue, battles, the field and (in progress) menus through the player's screen reader, with sound cues for navigation. Seven pre-releases since 21 November; the first release, v0.1.0, will be chapter 1 playable blind. Built with AI coding agents under a test-first workflow.

## The problem

Metaphor: ReFantazio on PC runs on a proprietary engine, so modding it is mostly reverse engineering, and the Steam release ships with Denuvo, an anti-tamper protection the mod never touches. A survey of official sources, reviews and the Steam page found no built-in text-to-speech, menu narration or screen-reader support. To give blind and visually impaired players speech, a mod has to find the game functions that show text, hook them, and hand that text to the player's screen reader.

## The approach

Find the functions that put text on screen, *hook* them (attach code that runs whenever a game function runs), decode the text, and hand it to one announcer that speaks through the screen reader.

Analysis stays inside fixed limits: reading open-source community mods for this game, a mod that reads memory, the game's data archives read offline with a read-only tool, and the shipped executable opened as it is in Ghidra, the NSA's open-source disassembler. Anti-debug plugins, dumping protected code and patching DRM checks are ruled out ([ADR 0002](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0002-analysis-methods-under-denuvo.md)). Every engine claim cites a saved source or is marked `[NEEDS VERIFICATION]`.

Finding a function to hook follows a [playbook](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/contributors/how-to/add-a-hook.md), each step ending in evidence:

1. **Find the function,** cheapest source first: community mods' source, then what the game reports at runtime, then the disassembler.
2. **Write a *signature*,** a byte pattern with wildcards that finds the function in memory, and check it matches exactly once, both in the executable on disk and in the running game.
3. **Pin the calling convention** from the cited source.
4. **Write the hook** against an interface, with the logic in a plain library, unit-tested with fakes.
5. **Prove it in the game:** a smoke test that shows every hook loaded and quits unattended, then a real run, saved as a source.

Knowledge moves one way: saved sources become findings pinned to a game build, findings become decisions (ADRs), and decisions become architecture rules that tests enforce. Each new hook starts from the saved sources, and its proof in the game becomes a new one.

## Architecture

It is a mod for Reloaded-II, the community mod loader this game's mods use. The code is split by risk ([ADR 0003](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0003-thin-hook-layer.md)):

- **`Metaphor.Hooks`**, the only project allowed to touch game memory or Windows APIs: the hooks, the hook loader, the memory reader and the speech backend.
- **`Metaphor.Composition`** wires the features together, so adding a feature doesn't mean editing the hook layer.
- **Five feature libraries:** Dialogue, Menus, Field, Battle and Updates. They depend on Core's interfaces, never on each other.
- **`Metaphor.Core`**: the known game builds, the hook signatures and the scan that finds them, the announcer and the transcript.

[20 architecture rules](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/coding-standards.md), enforced by 181 architecture tests (as of 5 December), keep it that way. Networking is limited to one update check per launch, native libraries load only from System32 or by full path, and every hook names the game builds it was checked on.

At startup, the hook loader checks the running game build (the SHA-256 of the executable) against the builds each hook names, scans memory for each signature, and installs a hook only where its signature matches exactly once. A failed hook is logged and the rest still install. Shared adapters catch anything a hook throws and always call the game's original function, so a bug in a hook can't skip the game's own code ([ADR 0006](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0006-hooks-through-reloaded-shared-hooks.md)).

**One voice.** Every feature hands its announcements to one announcer, and unit tests check the exact text it would say ([ADR 0004](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0004-announcements-and-transcript.md)). Behind it is [Prism](https://github.com/ethindp/prism), a library that talks to every screen reader, pinned to v0.18.3, fetched by SHA-256 and loaded by full path ([ADR 0005](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0005-prism-speech-backend.md)). If Prism doesn't start, the mod stays silent instead of failing.

**Sound cues** are generated in code by default. A testing sound set adds samples from free licences ([ADR 0033](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0033-sampled-cues-from-free-licensed-sets.md), [PR #1655](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/1655)). They are panned in stereo so a tone can say which side something is on. The sonar has designed timbres: a mallet for people, a bell for objects and a plucked string for exits ([ADR 0030](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0030-designed-timbres-from-the-navsounds-generator.md)).

## What a player gets

**Dialogue.** Story lines, reply choices, the speaker's name when it changes, narration, cutscene subtitles, and prompts such as Save complete ([PR #689](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/689)).

**Battle.** The command wheel, the targeted enemy, hits and knock-outs, skills with their costs, items, the Analyse screen's HP and known affinities, and the Victory screen with the experience actually awarded ([PR #1314](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/1314)).

**Menus.** Dozens of screens are spoken so far, from the title screen and settings to equipment, shops and the calendar, all following one rule for focus, repeat and detail ([ADR 0023](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0023-menus-speak-on-focus-with-repeat-and-detail-keys.md)). Menus are still in progress.

**Field.** What is nearby and where you are, built on the decoded *navmesh*, the game's map of walkable ground. A beacon sounds along a planned walkable path, with continuous sonar, wall tones and a map cursor with auto-walk ([PR #667](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/667)).

**Settings.** A spoken settings menu on `F2` and key help on `F1`, with presets (Full, Some sight, Most sight) that set many rows at once ([PR #1185](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/1185)).

**Installer.** Written for players who can't see the screen: Yes/No message boxes, speech through the running screen reader, pinned downloads, and presets by how much of the screen a player can see ([PR #1116](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/1116)).

## How it's built and shipped

- **One check script,** [`scripts/check.sh`](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/scripts/check.sh), runs from the git hooks and from CI, so local and CI checks are the same.
- **Fast on pull requests, full in the queue.** CI runs on Linux for a pull request, and the full Windows build, packaging and byte-for-byte rebuild run in the *merge queue*, which re-tests each pull request combined with the ones ahead of it before merging ([ADR 0008](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0008-ci-fast-path-and-windows-gate.md)). Five required checks gate `main`: `repo-rules`, `build`, `scripts`, `security` and `review-gate`.
- **A security-review stamp.** A commit touching the hook layer, the deploy scripts or the guards needs a review by a security-reviewer agent; its stamp hashes the staged change, and git hooks and CI refuse a commit without a matching one ([contributing guide](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/.github/CONTRIBUTING.md)).
- **Attested releases.** A tag makes CI build the release zip with the same recipe as every `main` build, rebuild and compare it, attest it, and draft a release with checksums ([PR #356](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/356)).
- **AI agents under one workflow** ([`docs/agents/workflow.md`](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/agents/workflow.md)). An agent claims an issue, works in its own git worktree and builds test-first. Before opening a pull request, a read-only reviewer tries to disprove the diff ([PR #1044](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/1044)); then auto-merge and the queue do the rest. Up to 3 agents work in parallel.
- **Testing flags.** A feature that still needs a by-ear check merges switched off, and a small pull request switches it on once I've heard it work ([PR #785](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/785)).

## Results

- **Reverse-engineering tooling:** batching headless Ghidra queries took 50 queries from 314 s to 12 s (27×), the project-lock wait from 180 s to 9 s, and a replayed 129-query session from 969 s to 173 s.
- **The check script's own test suite** (138 cases) went from 757 s to 6 s by running under WSL instead of Git Bash ([PR #344](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/344)).
- **A flaky CI, root-caused:** two parallel test shards each held NuGet's lock in their own TEMP folder, so both extracted the same package at once. A local harness failed 20 of 20 rounds before the fix and 0 of 15 after ([PR #805](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/805)).
- **Game data decoded instead of mapped by hand:** the game's enemy table has 801 rows, read from its own files; the minimap-to-world conversion put 183 of 267 map points within 40 units of where they belong, across 93 fields, with a median error of 0.
- **Listening:** over 150 "By ear" comments, mostly on the issue a change closes, record what I heard in the game.
- **Scale:** seven pre-releases (21 November to 3 December). As of 5 December: 931 merged pull requests since 13 November, 33 ADRs, over 5,000 test methods and 181 architecture tests.

## Trade-offs

- **Reloaded-II's shared hooks library,** which the loader already loads, so players install nothing extra ([ADR 0006](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0006-hooks-through-reloaded-shared-hooks.md)).
  <span class="tradeoff"><span class="tradeoff-label">The cost</span>the hooks depend on its API staying compatible across Reloaded-II updates; the smoke test catches a break.</span>
- **Property tests, not a fuzzer,** for the in-game parsers ([ADR 0015](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0015-property-tests-not-fuzzing.md)).
  <span class="tradeoff"><span class="tradeoff-label">The cost</span>less coverage of arbitrary byte inputs.</span>
- **Unsigned installer for now,** signed later through SignPath Foundation ([ADR 0017](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0017-ship-unsigned-sign-later-with-signpath.md)).
  <span class="tradeoff"><span class="tradeoff-label">The cost</span>Windows SmartScreen warns players.</span>
- **Fast Linux checks on pull requests, the full Windows gate only in the queue** ([ADR 0008](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0008-ci-fast-path-and-windows-gate.md)).
  <span class="tradeoff"><span class="tradeoff-label">The cost</span>a Windows-only failure shows up late.</span>
- **Generated tones first, samples only from free licences** ([ADR 0019](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0019-sound-cues-generated-and-played-through-winmm.md), still proposed; [ADR 0033](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0033-sampled-cues-from-free-licensed-sets.md) allows recorded samples under free licences, in testing). Generated tones have nothing to license.
  <span class="tradeoff"><span class="tradeoff-label">The cost</span>plain tones sound less natural, which is why the designed timbres came later (ADR 0030).</span>
- **Testing flags instead of held branches.** Merge early, switch on after a by-ear check.
  <span class="tradeoff"><span class="tradeoff-label">The cost</span>code that players don't run yet sits on `main`.</span>
- **A security-review stamp on guarded paths.**
  <span class="tradeoff"><span class="tradeoff-label">The cost</span>a review round on every hook or guard change.</span>

## Lessons

- **Missing speech wasn't the features' fault.** The Windows voice backend replaced queued lines instead of waiting for them. A paced backend fixed it.
- **Listen before switching on.** By-ear sessions find what tests can't: battle targeting passed its tests and was silent in the game ([PR #1248](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/1248)), and was fixed from probe logs about 14 hours later, the same day ([PR #1310](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/1310)).
- **Batch the slow tool.** Batching headless Ghidra queries is the 27× above, and it made a real reverse-engineering session, replayed, about 5.6 times faster.
- **Smaller briefs.** Long agent sessions ran to about 150 turns and 270k tokens. Now a brief holds one issue, and an agent searches before it reads ([PR #1050](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/1050), [PR #1055](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/1055)).

## What's next

- **v0.1.0, chapter 1 playable blind** ([#468](https://github.com/Sour-Dev-Home/metaphor-accessibility/issues/468)), released by chapter ([ADR 0016](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0016-release-by-chapter.md)). Its checklist ([#546](https://github.com/Sour-Dev-Home/metaphor-accessibility/issues/546)) has 57 of 108 items done (as of 5 December), and it is done when one start-to-finish run from a new game works by ear ([#627](https://github.com/Sour-Dev-Home/metaphor-accessibility/issues/627)). 138 issues are open.
- **Decided, in testing:** headphone 3D audio by the mod's own HRTF instead of Steam Audio ([ADR 0032](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0032-hrtf-by-our-own-convolution-with-the-mit-kemar-set.md), [PR #1476](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/1476)).
- **Proposed, not decided:** the mod's own text in per-language string tables (ADR 0025), cutscene audio descriptions placed by dialogue anchors (ADR 0027), and in-engine scene descriptions on a key, never over a voice ([ADR 0031](https://github.com/Sour-Dev-Home/metaphor-accessibility/blob/2ef4a4c/docs/adr/0031-in-engine-scene-descriptions-play-on-a-key-never-over-voice.md)). A testing build already speaks scene-card descriptions ([PR #1564](https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/1564)).
- **Collaboration:** the setup for a human collaborator (role, required reviews, code owners) was completed on 1 December ([#309](https://github.com/Sour-Dev-Home/metaphor-accessibility/issues/309)); no collaborator has joined.
- **Cutscene descriptions** come from [gpu-fleet](/projects/gpu-fleet), the GPU job fleet that ran pass 1 on chapter 1 on 3 December.

## Links

The mod is a non-commercial, fan-made accessibility tool for blind and visually impaired players. It is not affiliated with, endorsed by or sponsored by ATLUS or SEGA.

- [Repository](https://github.com/Sour-Dev-Home/metaphor-accessibility) (code GPL-3.0, docs CC BY 4.0)
- [Releases](https://github.com/Sour-Dev-Home/metaphor-accessibility/releases) (pre-releases only)
- [Architecture decisions](https://github.com/Sour-Dev-Home/metaphor-accessibility/tree/2ef4a4c/docs/adr)
