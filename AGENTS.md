# AGENTS.md

Instructions for coding agents that change this repository. To *use* MistLib in another
app, read [skills/mistlib-examples/SKILL.md](skills/mistlib-examples/SKILL.md) and
[llms.txt](llms.txt) instead.

This repository holds the MistLib wrappers (Web, Unity, Python), the samples and the
browser demos published on GitHub Pages. The engine itself lives in
[tik-choco-lab/mistlib](https://github.com/tik-choco-lab/mistlib). See the
[README](README.md#layout) for the layout and the full recipe list.

## Where versions come from

Only peers on the same engine version are supported, so version numbers are checked in CI.
Change them only at their source and let the checks find the copies:

| What | Source of truth |
| --- | --- |
| Engine version the wrappers and demos target | `scripts/engine-api.json` (`engineVersion`); the `fetch` default in `Justfile`, `peerDependencies` in `wrappers/web/package.json` and the demo import maps must match it |
| Web wrapper version | `wrappers/web/package.json`, changed only by `just publish` |
| Which versions work together, npm dist-tags, verified scope | `COMPATIBILITY.md` |

The READMEs, `llms.txt` and `skills/` repeat these versions. `just check` fails when they
disagree with each other; `just check-published` fails when they disagree with npm and
GitHub Releases.

## Commands

- `just fetch` — download the engine release artifacts (needed by Python, Unity and the evaluations).
- `just check` — offline: syntax, wrapper unit tests, engine API, release scripts, skills and guides. Run before you finish.
- `just check-published` — network: documented versions and dist-tags against npm and GitHub Releases.
- `just candidate-check <dir>` — the unpublished Web candidate with unpublished engine archives, in
  `target/candidate`. Keep such a candidate out of `develop` until its engine is published. See
  `scripts/candidate/README.md`.
- `just serve` — serve the browser demos; ES modules do not load from `file://`.
- `just peer-eval`, `just unity-check-selftest` — loopback evaluations (Linux, Node 22, Playwright Chromium). See `scripts/peer-eval/README.md` and `scripts/unity-check/README.md`.

## Rules

- `README.md`, `README.ja.md` and `README.zh-CN.md` change together; so do the three
  READMEs under `examples/` and `wrappers/`. The Unity `TutorialChat` script and its
  config must stay identical in all three top-level READMEs.
- Add user-visible changes to `CHANGELOG.md` under `## Unreleased`.
- When a version, a log line the guides quote or a public API changes, update
  `COMPATIBILITY.md`, the skill and `llms.txt` in the same change.
- No Unity Editor or player has run these packages yet (see `COMPATIBILITY.md`). Do not
  describe a check you did not run as passed; state what was not run.
- Do not commit fetched artifacts (`target/`, `mistlib-wasm/`,
  `wrappers/unity/MistLib/Runtime/Plugins/`), evaluation results or `.env`.
- Releases of the Web wrapper go through `just publish` and the **Publish web wrapper**
  workflow with npm 2FA approval; never run `npm publish` directly.
- Guides install only versions that are on npm. Until a Web wrapper release is approved, they
  install `wrappers/web` with `npm pack` from a named commit (`git -C mistlib-examples checkout
  <commit>`, a commit on GitHub whose `wrappers/web` is the candidate) and call the new version a
  release candidate.
  `just check-published` enforces this; do not weaken it. When the release is on npm, in one
  change: compare the npm tarball (`npm pack @tik-choco/mistlib-web@<version>`) with
  `wrappers/web`, switch the guides and the skill to the pinned npm install, update the
  dist-tags in COMPATIBILITY.md, run the published tutorial against that engine, and confirm
  that the **Check published versions** workflow passes.
