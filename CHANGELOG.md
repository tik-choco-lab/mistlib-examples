# Changelog

## Unreleased

- Web wrapper 0.3.1-beta.9 is on npm. The guides and the agent skill install it with
  `npm i @tik-choco/mistlib@0.8.0-beta.10 @tik-choco/mistlib-web@0.3.1-beta.9`
  instead of packing it from this repository.

## 2026-12-25 — engine 0.8.0-beta.10 (Web wrapper 0.3.1-beta.9)

- The Web, Unity and Python wrappers, the demos and the guides move from engine 0.8.0-beta.7 to
  0.8.0-beta.10 (0.8.0-beta.8 and 0.8.0-beta.9 were never published). The wrapper API does not
  change. Run the same engine on every peer: reload demo tabs that were opened before the update,
  and run `just fetch 0.8.0-beta.10` for Unity and Python.

- With engine 0.8.0-beta.10, Unity and Python peers whose join fails because no relay can be
  reached keep retrying in the background, so `RoomJoined` can follow `RoomJoinFailed`. Leave the
  room to stop the retries. In a browser the app still has to join again.

- COMPATIBILITY.md has new results for engine 0.8.0-beta.10, and a known issue that also affects
  0.8.0-beta.7: about one in ten browser pages restarted with the same node id needed about 18
  seconds to reconnect to another browser page. Use a new node id for each page load.

- The Web wrapper for engine 0.8.0-beta.10 is 0.3.1-beta.9, a release candidate until a maintainer
  approves it on npm. 0.3.1-beta.8 was prepared for engine 0.8.0-beta.7 and is skipped; it was
  never on npm. The wrapper README tells how to check npm and gives the install for both cases.
  The candidate for the unpublished engine 0.8.0-beta.8 and `just candidate-check` are removed.

- The Japanese and Chinese demo lists now open the 5-minute tutorial and the P2P multiplayer
  guide in the language of the list, whatever the browser language. The Chinese list no longer
  says that the tutorial is only in English and Japanese.

- The 5-minute tutorial no longer shows only "Waiting for another tab or device to connect"
  when the first connection does not happen. It says when the other side has been found and is
  connecting, and after a while tells apart two cases, each with what to try (English, Japanese
  and Chinese): nobody has been found for 30 seconds, or someone was found but no direct
  connection opened within 20 seconds. `?waitHint=<seconds>` shortens both for testing.

- The temporary Web wrapper install now checks out mistlib-examples commit `ae26ca0` before
  `npm pack`. A plain clone gets `main`, which still packs 0.3.1-beta.7, so the documented
  `0.3.1-beta.8` tarball was never created. `just check-published` now reads
  `wrappers/web/package.json` at the commit the guides name and fails when its version or
  engine requirement differs from the install command, or when a guide omits the commit.

- The Web wrapper README, the P2P multiplayer guide, COMPATIBILITY.md and the agent skill no
  longer tell readers to install `@tik-choco/mistlib-web@0.3.1-beta.8` from npm, where it is not
  published. They install the engine from npm and the wrapper packed from `wrappers/web`, and
  call 0.3.1-beta.8 a release candidate. `just check-published` keeps failing any guide that
  installs an unpublished version.

- COMPATIBILITY.md, the READMEs and the agent skill now state that the same engine version on
  every peer is the supported configuration and mixed versions are not supported, instead of
  saying peers connect only on the same version. Observed mixed-version connections stay
  recorded per pair.

- COMPATIBILITY.md records that the packed Web wrapper 0.3.1-beta.8 installs next to the npm
  engine 0.8.0-beta.7 and matches the files the evaluations load, and a repeat of the loopback
  evaluation (20 of 20 trials), `just play-mode-check` and the 5-minute tutorial (3 of 3 runs
  from `localhost`) with engine 0.8.0-beta.7 through the public relays. The wrapper is still
  not on npm.

- COMPATIBILITY.md records a check of the published 5-minute tutorial: two Chromium pages
  on one computer connected through the public relays and completed the message round trip
  in 3 of 3 runs. Other demo pages remain unverified.

- New `just check-published` (`scripts/check-published.mjs`) compares the versions in
  COMPATIBILITY.md, the READMEs, `llms.txt` and the agent skill with npm and GitHub Releases:
  documented dist-tags, pinned install commands, the Web wrapper's "requires engine" claims and
  the engine release assets. The **Check published versions** workflow runs it with
  `scripts/check-skills.mjs` daily and when those files change, so a release in another
  repository that moves `latest` or `beta` shows up without a change here. New
  [AGENTS.md](AGENTS.md) for coding agents that change this repository.

- The 5-minute tutorial and the P2P multiplayer game guide are available in English,
  Japanese and Simplified Chinese (`?lang=` or the browser language), with a language
  switcher. The tutorial, shared board and guide now link to each other and to their
  sources and READMEs. The Japanese and Chinese READMEs include the Unity `TutorialChat`
  script (`just check` fails if the three copies differ), and all three READMEs summarize
  the verified scope.

- New agent skill [`skills/mistlib-examples`](skills/mistlib-examples/SKILL.md) for AI
  coding agents: which Unity package and versions to use, which sample to start from, and
  how to check a Unity integration in two separate steps (first exchange with a browser,
  then repeated Play Mode sessions). `just check` now fails when the skill's versions,
  links, Unity configuration or quoted log lines disagree with COMPATIBILITY.md, the
  READMEs or the code (`scripts/check-skills.mjs`).

- The READMEs (English, Japanese, Chinese), the Unity wrapper READMEs and COMPATIBILITY.md
  now say which Unity package to use: this repository's wrapper (`MistLib.MistEngine`,
  engine 0.8.0-beta.6) is recommended; mistlib-unity (`MistClient`, engine 0.7.1) is for
  apps whose peers all run 0.7.1. They also describe the repeated Play Mode check.

- `scripts/unity-check`: `just unity-project <dir>` creates a clean Unity 6 project with
  this repository's wrapper, the README's `TutorialChat` and Test Runner tests for the
  first exchange and for repeated Play Mode sessions; `just unity-browser-peer` is the
  headless browser side; `just unity-check-selftest` tests the browser side against a
  native stand-in for Unity. The Unity tests have not been run in a Unity Editor yet.

- Known issue documented: with engine 0.8.0-beta.6, a peer that stays in a room stops
  answering new node ids after a few have come and gone, which affects repeated Play
  Mode sessions against one open browser tab. Reload the tab to continue.

- `just peer-eval` measures first connection, message round trips and reconnection
  between native (Python wrapper) and browser (Web wrapper in Chromium) peers without
  leaving the computer: a loopback Nostr relay and no STUN/TURN servers. It writes one
  JSON line per trial and a Markdown summary with versions, success rates and timings.
  [COMPATIBILITY.md](COMPATIBILITY.md) has the results for engine 0.8.0-beta.6.

- Known issue documented: with engine 0.8.0-beta.6, a peer that joins again under the
  same node id (leave and rejoin, or a restart with a fixed id) receives the first
  messages from peers that stayed about 8 seconds late. The Unity and Python READMEs
  explain how to avoid it by using a new node id.

- New [COMPATIBILITY.md](COMPATIBILITY.md) lists which engine, npm, Unity and Python
  package versions connect to each other and to the browser demos, the mistakes that most
  often stop a first connection (for example `npm i @tik-choco/mistlib-web` without a
  version installs the 0.7.1 line), and what has and has not been verified.

- Unity wrapper: repeated Play Mode sessions in one Editor are safer. When Play Mode
  ends while a room join is still starting, `MistEngine` now waits up to 5 seconds for
  the engine's late answer instead of letting it reach unloaded scripts; static state
  is reset at the start of each session, so skipping the domain reload works; and a
  failed initialization no longer tries to join a room. `IsInitialized` reports whether
  the engine accepted the configuration. The Unity wrapper README explains the remaining
  Play Mode limits. Not yet tested in a Unity Editor.

- `just play-mode-check` replays the native call order of repeated Play Mode sessions
  and reports whether each session reconnects and whether callbacks arrive after
  leaving. `just check` now also runs the Python and Web wrapper unit tests.

- The README has a quickstart for connecting a Unity app to the browser text
  tutorial on another device. It lists the engine version, relays, invite salt,
  invite code and room to set on both sides, includes a Unity script that logs
  the connected peer and replies to messages, and explains how to tell whether
  a failed attempt stopped at the engine or room, relay, or discovery stage.
  Available in English, Japanese, and Simplified Chinese.

- The demo list offers "Return to your last room" under the shared board game
  after you join a room, so you can get back to the same room with your friends
  in one click. The room is remembered only in this browser's local storage; the
  link stays hidden when nothing is saved. Available in English, Japanese, and
  Simplified Chinese.

- The browser demos site checks its published pages on every deploy. The
  shared board game, the P2P multiplayer guide, and the demo list are served at
  the same paths as in the repository, and a deploy now fails visibly if any of
  them is not reachable.

- Each shared board room link now opens its own private room. Opening the board
  without a link starts a new room, and only people with that link join it.
  Existing room links keep working.

- Browser demos now show a visible networking engine startup error with recovery steps.

- The media demo keeps its "waiting for another peer" placeholder visible until
  the first remote stream arrives, shows it again when the last remote stream
  ends, and says when a peer is connected but not sharing media yet.

- Python examples now show where they looked for the native MistLib engine and
  how to download it when startup fails. If the engine is present but cannot
  load, the error includes the system's explanation.

## 2026-12-12 — engine 0.8.0-beta.7 (Web wrapper 0.3.1-beta.8)

- Wrappers, demos, scripts and documentation target MistLib 0.8.0-beta.7, the engine MISTL
  `develop` now builds. Use the same MistLib version on every peer. The engine API the
  wrappers use is unchanged (45 of 45 exports), so updating needs only new version pins
  (engine 0.8.0-beta.7, Web wrapper 0.3.1-beta.8 once it is on npm). The Web
  wrapper's peer dependency requires exactly 0.8.0-beta.7. Version 0.3.1-beta.8 is on npm
  only after a maintainer approves the staged release; until then npm's `beta` tag
  (0.3.1-beta.7) still requires engine 0.8.0-beta.6.
- Engine fixes in beta.7, measured here on one Linux computer with `just peer-eval` (100 of 100
  trials passed): joining again or restarting with the same node id no longer holds messages for
  about 8 seconds (now 0.02–0.83 s median), and a peer that stays in a room keeps answering new
  node ids (one browser peer answered 15 of 15 replayed Unity sessions). The Known issues in
  COMPATIBILITY.md are marked fixed. Not checked in a Unity Editor, on Windows or macOS, or over
  real networks.

## 2026-12-03 — engine 0.8.0-beta.6 (Web wrapper 0.3.1-beta.7)

- The Web wrapper and browser demos require MistLib 0.8.0-beta.6 to match
  peers using mistl 0.4.0-beta.1. Use the same MistLib version on every peer.
- The engine functions, event names and event codes used by the wrappers are
  unchanged from 0.8.0-beta.5, so updating needs only new version pins:
  `npm i @tik-choco/mistlib@0.8.0-beta.6 @tik-choco/mistlib-web@0.3.1-beta.7`.
  The Web wrapper's peer dependency requires exactly 0.8.0-beta.6.

## 2026-11-29 — engine 0.8.0-beta.5 (Web wrapper 0.3.1-beta.6)

- Pin wrappers, demos, scripts and documentation to engine 0.8.0-beta.5;
  exported FFI/WASM APIs and event codes remain unchanged.
- Engine: native peers that both run 0.8 now connect over ICE+QUIC (BBRv3)
  instead of WebRTC; browser pairs and older native peers stay on WebRTC, and a
  path that blocks QUIC falls back to WebRTC within a few seconds. Opt out with
  `"webrtcIceQuic": false`. New native-only key `webrtcSctpCongestion`
  (`"reno"` default, `"bbr3"`). Native `get_stats` nodes report `link`.
- Engine fixes: STUN retransmission during server-reflexive gathering, DTLS
  final-flight retransmission, and a retry of a stalled initial relay connect.
- Engine fixes in beta.3–beta.5: the Linux native library is built against
  glibc 2.39 (Ubuntu 24.04) with baseline x86-64 C code, so it loads on older
  distributions and on CPUs without AVX again (0.7.3 and 0.8.0-beta.2 required
  glibc 2.43; beta.4 could crash without AVX); native ICE+QUIC links send storage
  chunks in order with control and media-announcement streams first, which
  fixes stalled storage transfers on slow links.

## 2026-11-20 — engine 0.7.3-beta.6 (Web wrapper 0.3.1-beta.5)

- Pin wrappers, demos, scripts and documentation to engine 0.7.3-beta.6;
  event codes remain unchanged.
- Engine fix: native WebRTC answers renegotiations with the established DTLS
  role.
- Web: add `setLocalTrackEncoding(trackId, { maxBitrateBps, maxFramerate,
  degradationPreference })` for the new WASM export `set_local_track_encoding`,
  which caps RTP senders for a local track in every joined room.

## 2026-11-05 — engine 0.7.3-beta.5 (Web wrapper 0.3.1-beta.4)

- Pin wrappers, demos, scripts and documentation to engine 0.7.3-beta.5;
  exported APIs and event codes remain unchanged.
- Engine fix: `nostr_auto` now also prefers a loopback relay found in the
  fetched relay list (the default list includes `ws://localhost:7447`); when it
  opens, the listed remote relays are not contacted.

## 2026-11-05 — engine 0.7.3-beta.4 (Web wrapper 0.3.1-beta.3)

- Pin wrappers, demos, scripts and documentation to engine 0.7.3-beta.4;
  exported APIs and event codes remain unchanged.
- Default to `nostr_auto`, which prefers configured local relays before falling
  back to remote relays. Web and Python invite guards cover `nostr_auto` and
  `nostrAuto`; the Web defaults merge covers both as well as `nostr`.
- Switch the Web demos to `nostr_auto`; Python demos use the updated default.

## 2026-11-05 — Web wrapper 0.3.1-beta.2

- feat(web): expose storage_add_owned / storage_add_pinned_owned (zero-copy, mistlib 0.7.3-beta.3)

## 2026-11-04 — engine 0.7.3-beta.3 (Web wrapper 0.3.1-beta.1)

- Target engine 0.7.3-beta.3 (npm `beta` dist-tag, GitHub prerelease) exactly
  across wrappers, demo import maps, scripts and API manifests; fetch local
  native and WASM artifacts with `just fetch 0.7.3-beta.3`. The exported API and
  the event codes 0–12 / 100–101 are unchanged from 0.7.1; the engine changes
  since then are internal (signaling load bounds, WebRTC recovery, storage
  transfer robustness, wasm storage work off the main thread).
- Version checks in `sync-mistlib.sh`, `check-engine-api.mjs` and the
  update-engine workflow now accept semver prerelease versions.
- Add `just publish status|beta|stable [--unity] [--push] [--dry-run]` for Web
  wrapper releases. Prereleases are staged under the npm `beta` dist-tag; a
  stable wrapper is refused while the engine pin is a prerelease.

## 2026-10-26 — engine 0.7.1 (Web wrapper 0.3.0, Unity package 0.2.0)

- Target engine 0.7.1 exactly across wrappers, demo import maps, scripts and API
  manifests. Engine 0.7.1 is published on GitHub Releases and npm; fetch local
  native and WASM artifacts with `just fetch 0.7.1`.
- Web wrapper 0.3.0 (breaking): adopt the unified event codes 0–12, including
  node position updates (7), connection loss (9), and room lifecycle (10–12).
  TypeScript constants now have literal values. Media codes stay 100/101.
- Unity package 0.2.0 (breaking): replace misleading `MistLibMessageType` members
  with canonical callback names and values, including native room events. The
  sync manager handles `Raw` (0); room readiness/failure/leave and connection loss
  are logged when callbacks reach the main thread.
- Python (source package, no independent version): rename `EVENT_JOIN` and
  `EVENT_LEAVE` to `EVENT_PEER_CONNECTED` and `EVENT_PEER_DISCONNECTED`, without
  aliases. Export all 13 application events and log native room lifecycle events.
- Document native-compatible Web peer/AOI payloads: UTF-8 `joined`, `entered`,
  and `left`, rather than the old WASM payloads.
- Add offline event/export/pin validation and callback contract tests. Restrict
  engine update automation to the supported manifest version.
