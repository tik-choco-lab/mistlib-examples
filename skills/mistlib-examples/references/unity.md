# Unity: first exchange with a browser, then repeated Play Mode

> **Candidate checkout:** the source pins target engine `0.8.0-beta.8`; the install commands using beta.7 below refer to the previous verified baseline. For beta.8 testing, use the exact CI engine candidate; do not assume it is published or mix it with beta.7.


This is the recommended Unity path: the Unity wrapper in this repository (`wrappers/unity`,
C# API `MistLib.MistEngine`) with engine 0.8.0-beta.7. The source for these steps is the README
section [Exchange messages between Unity and a browser](../../../README.md#exchange-messages-between-unity-and-a-browser)
and the [Unity wrapper README](../../../wrappers/unity/README.md). If they differ from this page,
follow them and tell the user.

Run the two checks in order and report them separately. Start check 2 only after check 1 passed.

## Before you start

- Unity 6 (6000.0) or later on Windows x86_64, Linux x86_64 or macOS on Apple silicon.
- A copy of mistlib-examples with `just`, `curl` and `unzip`. Run `just fetch 0.8.0-beta.7` at its
  root. This places the native plug-ins in `wrappers/unity/MistLib/Runtime/Plugins/`.
- No local Nostr relay running on either machine when the browser uses public relays.
- Record the Unity version, the OS, and whether the browser runs on the same computer, the same
  network or another network.

## Check 1: clean Unity project to browser, first exchange

1. Create a new Unity project from a standard template, or run `just unity-project <empty-dir>`,
   which writes a project that references the wrapper and contains the README's `TutorialChat`.
   Open `Packages/manifest.json` and confirm that no other `com.tik-choco.mistlib` (for example
   mistlib-unity 0.7.1) is listed. Both packages share that name.
2. **Browser:** open the hosted
   [text tutorial](https://tik-choco-lab.github.io/mistlib-examples/examples/web/tutorial/) and
   select **Copy**. The invite code is the text after `#` in the copied link. Keep this tab open.
3. **Unity:** in **Package Manager**, choose **Install package from disk** and select
   `wrappers/unity/MistLib/package.json` (skip this with a project from `just unity-project`).
4. Add an empty GameObject with the **Mist Engine** component. Set **Room Id** to `text-chat`,
   leave **Custom Node Id** empty, and paste this into **Config Json**, replacing
   `PASTE-CODE-HERE` with the invite code:

   ```json
   {"signaling":{"mode":"nostr_auto","nostr":{"relays":[],"discoveryKind":25049,"messageKind":25050,"ttlSeconds":600,"maxClockSkewSeconds":300,"inviteSalt":"mistlib-text-tutorial","inviteCode":"PASTE-CODE-HERE"}}}
   ```

5. Add the README's `TutorialChat` script to the same GameObject. It logs
   `Connected to <peer-id>` on `PeerConnected` and answers each `Raw` message with
   `Unity got: <text>`, sent with `ReliableOrdered` in room `text-chat`.
6. Set **Preferences > General > Script Changes While Playing** to
   **Recompile After Finished Playing** or **Stop Playing And Recompile**.
7. Enter Play Mode and, after `Connected!` in the browser, send a message from the browser.

Pass when all of these appear, in this order (the browser texts are from the English page; add
`?lang=en` before the `#` if the browser shows another language):

| Where | Expected |
| --- | --- |
| Unity Console | `MistLib 0.8.0-beta.7 initialized; joining room: text-chat` |
| Unity Console | `Joined room: text-chat` |
| Unity Console | `Connected to <peer-id>` |
| Browser | `Connected!` |
| Unity Console, after the browser sends | `Received: <text>` |
| Browser | `RAW Unity got: <text>` in the event log, and `Round trip complete!` |

If it stops, report the last line that appeared and check:

| Stopped after | Check |
| --- | --- |
| `DllNotFoundException` or `EntryPointNotFoundException` | Run `just fetch 0.8.0-beta.7` again; the plug-in for this OS must be in `Runtime/Plugins/` |
| `the engine rejected the signaling configuration` or `MistLib was not initialized` | **Config Json** is valid JSON and the invite code is not empty |
| `Room join failed` | The message after it, then the same as above |
| `Joined room` but no `Connected to` within 30 seconds | Room, invite salt and invite code match exactly; `"relays": []`; no local relay; both sides report 0.8.0-beta.7. Corporate or mobile networks may need TURN |
| `Connected to` but no `Received:` | The script is on the same GameObject; the browser sent after `Connected!` |

Stop here if check 1 fails.

## Check 2: repeated Play Mode in one Editor

The Editor keeps the native engine loaded until it quits, and the Unity wrapper does not
unregister its callbacks, so each Play Mode session initializes the same loaded engine again. Check 1
does not cover this.

Keep the Editor and the browser tab open and **Custom Node Id** empty. Repeat five times:

1. Enter Play Mode. Wait for `Connected to <peer-id>` and a new `PEER_CONNECTED` in the browser.
2. Send a message from the browser. Wait for `Received:` in Unity and `RAW Unity got:` in the browser.
3. Exit Play Mode. The browser logs `PEER_DISCONNECTED` within a few seconds.

If the project skips the domain reload (**Enter Play Mode Settings**), run the five sessions
again with that setting.

Pass when every session connects and completes the round trip, the Console shows no errors or
exceptions after Play Mode ends, and the Editor does not crash or freeze. Report how many sessions
passed, the first session that failed, and its last log line.

If a later session does not connect within 30 seconds, first check that both sides report engine
0.8.0-beta.7: with 0.8.0-beta.6, a browser peer that stayed in the room answered only a few new
node ids. Then reload the browser tab (the invite code after `#` stays the same) and enter Play
Mode again. Report that session as failed, with its last log line. An exception or crash after exiting Play Mode is not this limit: record the
stack trace and whether domain reload was on, and restart the Editor before continuing.

## Automated variant

`scripts/unity-check/` in mistlib-examples runs both checks from the command line with Unity's
Test Runner and a headless browser peer on a loopback relay; see its
[README](../../../scripts/unity-check/README.md). Its Unity tests have not been run in a Unity
Editor yet. If you use it, report its two results separately as well.

## Reporting

Report check 1 and check 2 separately, each with pass or fail, Unity version, OS, network
placement and the engine version that `MistEngine.I.GetVersion()` returned. If you could not run
Unity yourself, say so and do not describe either check as passed.
