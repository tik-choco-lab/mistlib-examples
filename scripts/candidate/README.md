# Checking an unpublished Web candidate with its engine candidate

`develop` stays on the newest **published** engine, so `just check` and the **Check published
versions** workflow keep passing. A candidate that needs an unpublished engine is kept here as a
patch and is checked together with the engine's own release archives in a separate tree. Nothing
in that check reads the unpublished version from npm, jsDelivr or GitHub Releases.

Current candidate: Web wrapper 0.3.1-beta.8 with engine 0.8.0-beta.8. It is the sum of

1. this checkout, including uncommitted changes to tracked files,
2. commit `8a3355f` (branch `release-prep/web-engine-beta.8`, PR #1), and
3. [`web.patch`](web.patch), the fixes to the guides and `sync-mistlib.sh` made after that commit.

## Before the engine is published

Requirements: Linux x86_64, `just`, `unzip`, Python 3, Node 22 and Playwright's Chromium
([details](../peer-eval/README.md#requirements)). The first run in a new tree installs Playwright
from npm.

Put these engine files in one directory. `qa/package.py` in the engine repository writes them, and
its quality workflow uploads them as the artifacts `candidate-wasm` and
`candidate-native-linux-x86_64`:

- `candidate-wasm.json`, `tik-choco-mistlib-<version>.tgz`, `mistlib-wasm-v<version>.zip`
- `candidate-native-linux-x86_64.json`, `mistlib-native-linux-x86_64-v<version>.zip`

```bash
# From a workflow run; skip this when the files were built locally.
for name in candidate-wasm candidate-native-linux-x86_64; do
  gh run download <run-id> -R tik-choco-lab/mistlib -n "$name" -D target/engine-dist
done

just candidate-check target/engine-dist
```

The command builds the candidate in `target/candidate` (replaced on every run, not tracked) and
stops at the first failure:

| Check | What it shows |
| --- | --- |
| Patches apply | The candidate still fits the current `develop` |
| Engine archives | SHA-256 matches the manifests, both archives come from one engine commit, and the npm tarball and the WASM bundle have the same content |
| `just check` | Versions, guides, wrappers and scripts of the candidate agree |
| `check-engine-api.mjs <version> <engine.tgz> <wrapper.tgz>` | Both tarballs install together with npm offline, the peer dependency is met, and the engine has every export and event value the wrapper uses |
| `just peer-eval --trials 1` | First connection, messages and reconnection on loopback, with the candidate wrapper in Chromium and the native engine |

Run it again when `develop`, the candidate or the engine commit changes. A pass holds only for the
engine commit it prints.

Last run: 2026-12-18 on `4774d24` plus the change that added this page, with a local build of engine
commit `1364935` (`tik-choco-mistlib-0.8.0-beta.8.tgz` sha256 `901b7feb…4886fb`). Everything passed,
20 of 20 loopback trials. The archives the engine's release workflow will publish were not available
yet; run it again with those.

## Only after the engine is published

These read npm, jsDelivr or GitHub Releases. Until the engine is published they fail in
`target/candidate`, and that is not a defect of the candidate. Run them there, after a
`just candidate-check`, once the engine is on npm **and** GitHub Releases:

| Check | What it adds |
| --- | --- |
| `node scripts/check-published.mjs` | The documented versions, dist-tags and release assets exist |
| `node scripts/check-engine-api.mjs 0.8.0-beta.8` | The engine on npm has the exports and event values |
| `just fetch` | The release assets for all three platforms download and are placed |
| `just peer-eval --trials 1 --verify-published` (after `just fetch`) | jsDelivr serves the same files as the release, and they pass the evaluation |
| The install commands in [`wrappers/web/README.md`](../../wrappers/web/README.md) of the candidate, in an empty project | The npm engine installs with the packed wrapper |
| `just serve`, then the tutorial in two tabs | The demos load the engine from jsDelivr and connect through the public relays |

When the engine's npm `beta` tag moves to 0.8.0-beta.8, `check-published.mjs` reports the
`@tik-choco/mistlib` row of `COMPATIBILITY.md`, on `develop` as well as in the candidate. Change
that cell when you adopt the candidate.

The Web wrapper itself can be checked from npm only after its own release; see the last rule in
[AGENTS.md](../../AGENTS.md#rules).

## Adopting the candidate

Do this only after the checks above pass. On `develop`:

1. Merge `8a3355f` with a merge commit. The guides tell readers to check out that commit, so do not
   squash or rebase it.
2. `git apply --3way scripts/candidate/web.patch`
3. Update the `beta` cell in `COMPATIBILITY.md`, record the results, and remove `web.patch`.
4. Run `just check` and `just check-published`.

For the next candidate, set `CANDIDATE` and `CANDIDATE_REF` in [`check.sh`](check.sh), write a new
`web.patch`, and update the versions on this page.
