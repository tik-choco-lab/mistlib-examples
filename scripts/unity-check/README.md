# Unity verification kit

Two separate checks of the Unity wrapper (`wrappers/unity/MistLib`, engine
0.8.0-beta.10) in a clean Unity 6 project:

| Check | Test | Unity side passes when |
| --- | --- | --- |
| First exchange | `MistLibCheck.FirstExchangeTest` | The project connects to the browser peer, receives its message and runs the reply, with no errors |
| Play Mode repeat | `MistLibCheck.PlayModeRepeatTest` | `N` sessions (default 5) in one Editor each do the same under a new node id, with no errors or exceptions, including for 6 s after exiting |

## What has and has not been verified

- **Run here (2026-12-25, Linux x86_64, engine 0.8.0-beta.10):** `just unity-check-selftest`
  passed 1 of 1 run (4 of 4 runs with engine 0.8.0-beta.6 on 2026-12-10). The same harness with
  one browser peer for 5 sessions (no `--fresh-browser`) passed 3 of 3 runs. It runs the browser peer against `fake_unity.py` (Python wrapper and
  native engine) on a loopback relay: 1 session, then 5 sessions in one process with
  `--fresh-browser`. It covers the browser peer, the generated configuration and the native
  call order of repeated Play Mode sessions. It runs no C# and has no managed domain reload.
- **Not run:** the C# under `template/` and the root README's `TutorialChat` have **not
  been compiled or run** with this kit (no Unity Editor, .NET or Mono was available).
  Compile errors, package resolution, native plugin import and behavior across domain
  reloads are all unverified.

## Requirements

Unity 6000.0 or later, Node 22, `just`, and a copy of this repository on the same
computer as the Editor. The browser peer uses `mistlib-wasm/pkg` from `just fetch` and
Playwright's Chromium (Playwright is installed into `scripts/peer-eval/node_modules` on
first use; if Chromium is missing, run
`node scripts/peer-eval/node_modules/playwright/cli.js install chromium`).

## Run the checks

Run `just` from the repository root.

```sh
just fetch 0.8.0-beta.10
just unity-project /tmp/x      # the directory must be empty or not exist
```

### First exchange

Terminal 1. Wait for the `READY:` line before starting Unity. `--timeout` covers the
whole run, including Unity's first import, so allow plenty:

```sh
just unity-browser-peer --project /tmp/x --sessions 1 --timeout 900
```

Terminal 2 (`Unity` is the Editor executable; do not add `-quit` with `-runTests`):

```sh
Unity -batchmode -nographics -projectPath /tmp/x -runTests -testPlatform EditMode \
  -testFilter MistLibCheck.FirstExchangeTest -testResults /tmp/x-first.xml -logFile /tmp/x-first.log
```

### Play Mode repeat

Terminal 1:

```sh
just unity-browser-peer --project /tmp/x --sessions 5 --timeout 900
```

Terminal 2, after `READY:`:

```sh
Unity -batchmode -nographics -projectPath /tmp/x -runTests -testPlatform EditMode \
  -testFilter MistLibCheck.PlayModeRepeatTest -testResults /tmp/x-repeat.xml -logFile /tmp/x-repeat.log
```

For another session count, pass the same number as `--sessions` and as Unity's
`MISTLIB_CHECK_SESSIONS` environment variable.

With engine 0.8.0-beta.6, one browser peer that stayed in the room usually stopped answering
new Unity sessions from about the third one on, because identities that left kept its two
discovery-responder slots. Engine 0.8.0-beta.7 and later fix this (see
[Known issues](../../COMPATIBILITY.md#known-issues)). Run the repeat check twice and report both:

1. `--sessions 5` as above, one browser peer for all sessions (what a developer with an open
   tutorial tab sees). With 0.8.0-beta.10 it should pass; report a failure with `no new peer`.
2. `--sessions 5 --fresh-browser`: a new browser peer for each session after the first.
   This isolates the Unity side. It must pass.

## Pass criteria

A check passes only when **both** sides pass:

- Unity exits 0, the result XML shows the test as passed (not zero tests run), and the
  log contains `MISTLIB_CHECK first-exchange ok` or `MISTLIB_CHECK play-mode-repeat ok`.
- The browser peer exits 0 with `1/1` or `5/5 session(s) passed`: each new peer returned
  `Unity got: <text>` within 30 s. Only the browser can judge that the reply arrived.

The browser peer writes timings to `results/` (ignored by Git), without node ids or
addresses.

## Options and details

- `--relay local` (default): a Nostr relay on `127.0.0.1`, ICE servers off and a fresh
  invite code.
- `--relay public`: `"relays": []`, the engine's public relay list and default ICE
  servers. This contacts public servers.
- Unity reads the configuration from `MISTLIB_CHECK_CONFIG` (JSON text or a file path),
  otherwise from `<project>/MistLibCheck/config.json`.
- The project's `TutorialChat.cs` and configuration are extracted from the root
  `README.md`, so the documented code is what gets tested. Generation fails if either
  block is not found.
- `com.unity.test-framework` is set to 1.4.6, from the 1.4 line made for Unity 6000.0.
  If your Editor needs another version, change `Packages/manifest.json` in the generated
  project.
- The wrapper is referenced by an absolute `file:` path. Unity may write `.meta` files
  into `wrappers/unity/MistLib`; do not mistake them for source changes.

## Manual path

To check by hand with the public tutorial page (this contacts public relays):

1. Generate a project with `just unity-project /tmp/y` and open it in the Editor.
2. Open the [text tutorial](https://tik-choco-lab.github.io/mistlib-examples/examples/web/tutorial/)
   and select **Copy**. The invite code is the text after `#`.
3. Add an empty GameObject with **Mist Engine** and **Tutorial Chat**. Set **Room Id** to
   `text-chat`, and set **Config Json** to the contents of `MistLibCheck/config.readme.json`
   with `PASTE-CODE-HERE` replaced by the invite code.
4. Enter Play Mode, wait for `Connected to …`, and send a message from the browser. The
   page should show `Round trip complete!`.
5. For the repeat check, exit Play Mode, wait a few seconds, confirm the Console shows no
   errors, and repeat step 4 five times. If a later session does not connect within 30 s,
   reload the browser tab (the invite code after `#` stays the same, and the page joins
   with a new node id), then enter Play Mode again. Report that session as the known limit
   above, not as a pass.
