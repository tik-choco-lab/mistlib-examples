#!/usr/bin/env python3
"""Replay the native call order of repeated Unity Editor Play Mode sessions.

The Unity Editor keeps a native plugin loaded for the whole Editor process, so
every Play Mode session after the first calls into an engine that is already
initialized. This script drives the same native library through ctypes in that
order and checks that each session joins its room and reaches a peer again:

    session N: register callbacks (new pointers, like a new managed domain)
               -> init_with_config(new node id) -> join_room
               -> wait for RoomJoined and PeerConnected -> leave_all_rooms

It also counts callbacks that arrive after leave_all_rooms() has returned,
both after a connected session and after one that leaves while its join is
still starting (exiting Play Mode right after entering it). In Unity such late
callbacks run into the previous managed domain if a domain reload happens in
between, so the count tells how wide that window is.

A second process stays in the room as the peer. Discovery uses the engine's
public Nostr relays, so the check needs internet access.

    python3 scripts/play-mode-reentry.py [--sessions 3] [--timeout 60]

It does not reproduce managed domain reloads: Python keeps every callback
alive, while Unity frees the previous domain's callbacks (see the Unity
wrapper README).
"""
import argparse
import ctypes
import json
import os
import platform
import queue
import subprocess
import sys
import threading
import time
import uuid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PEER_CONNECTED, ROOM_JOINED, ROOM_JOIN_FAILED, ROOM_LEFT = 2, 10, 11, 12

EVENT_V2 = ctypes.CFUNCTYPE(None, ctypes.c_uint32,
                            ctypes.c_void_p, ctypes.c_size_t,
                            ctypes.c_void_p, ctypes.c_size_t,
                            ctypes.c_void_p, ctypes.c_size_t)
LOG = ctypes.CFUNCTYPE(None, ctypes.c_uint32, ctypes.c_void_p, ctypes.c_size_t)


def load():
    name = {"Linux": "libmistlib.so", "Darwin": "libmistlib.dylib"}.get(platform.system(), "mistlib.dll")
    path = os.environ.get("MISTLIB_PATH") or os.path.join(ROOT, "target", "release", name)
    if not os.path.exists(path):
        sys.exit(f"native library not found at {path}; run `just fetch` first")
    lib = ctypes.CDLL(path)
    lib.init_with_config.restype = ctypes.c_bool
    lib.init_with_config.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.c_size_t]
    lib.join_room.argtypes = [ctypes.c_char_p, ctypes.c_size_t]
    lib.register_event_callback_v2.argtypes = [EVENT_V2]
    lib.register_log_callback.argtypes = [LOG]
    lib.get_version.restype = ctypes.c_uint32
    lib.get_version.argtypes = [ctypes.c_char_p, ctypes.c_size_t]
    return lib


def version(lib):
    buf = ctypes.create_string_buffer(64)
    n = lib.get_version(buf, 64)
    return buf.raw[:n].decode()


def config(invite):
    return json.dumps({"signaling": {"mode": "nostr_auto", "nostr": {
        "relays": [], "discoveryKind": 25049, "messageKind": 25050, "ttlSeconds": 600,
        "maxClockSkewSeconds": 300, "inviteSalt": "mistlib-play-mode-reentry",
        "inviteCode": invite}}}).encode()


def text(ptr, length):
    return ctypes.string_at(ptr, length).decode("utf-8", "replace") if length else ""


def start(lib, node_id, invite, room, events, keep):
    """One 'Play Mode session': fresh callbacks, init, join."""
    def on_event(kind, room_ptr, room_len, from_ptr, from_len, data_ptr, data_len):
        events.put((kind, text(room_ptr, room_len), text(from_ptr, from_len), text(data_ptr, data_len)))

    def on_log(level, ptr, length):
        pass

    cbs = (EVENT_V2(on_event), LOG(on_log))
    keep.extend(cbs)  # Unity would free these on domain reload; Python must not.
    lib.register_event_callback_v2(cbs[0])
    lib.register_log_callback(cbs[1])
    nid = node_id.encode()
    cfg = config(invite)
    if not lib.init_with_config(nid, len(nid), cfg, len(cfg)):
        raise RuntimeError("init_with_config rejected the configuration")
    r = room.encode()
    lib.join_room(r, len(r))


def wait_for(events, wanted, deadline):
    seen = []
    while time.time() < deadline:
        try:
            ev = events.get(timeout=0.5)
        except queue.Empty:
            continue
        seen.append(ev[0])
        if ev[0] == ROOM_JOIN_FAILED:
            raise RuntimeError(f"room join failed: {ev[3]}")
        if ev[0] == wanted:
            return ev
    raise TimeoutError(f"event {wanted} not seen; got {seen}")


def late_events(lib, events, seconds):
    """Leave every room, then collect callbacks that arrive after the call returned."""
    lib.leave_all_rooms()
    while not events.empty():  # delivered during the blocking leave
        events.get_nowait()
    left = time.time()
    late, end = [], left + seconds
    while time.time() < end:
        try:
            kind, _room, _sender, data = events.get(timeout=0.05)
            late.append((kind, data, round(time.time() - left, 2)))
        except queue.Empty:
            pass
    return late


def peer(invite, room, seconds):
    lib = load()
    events, keep = queue.Queue(), []
    start(lib, f"peer-{uuid.uuid4().hex[:8]}", invite, room, events, keep)
    time.sleep(seconds)
    lib.leave_all_rooms()


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--sessions", type=int, default=3)
    ap.add_argument("--timeout", type=float, default=60)
    ap.add_argument("--late-window", type=float, default=5,
                    help="seconds to watch for callbacks after leave_all_rooms returns")
    ap.add_argument("--peer", nargs=3, metavar=("INVITE", "ROOM", "SECONDS"), help=argparse.SUPPRESS)
    args = ap.parse_args()
    if args.peer:
        peer(args.peer[0], args.peer[1], float(args.peer[2]))
        return

    invite, room = uuid.uuid4().hex, "play-mode-reentry"
    lib = load()
    print(f"engine {version(lib)}")
    budget = args.sessions * (args.timeout + 5) + 10
    proc = subprocess.Popen([sys.executable, "-I", os.path.abspath(__file__), "--peer", invite, room, str(budget)])
    events, keep = queue.Queue(), []
    failures = 0
    try:
        for n in range(1, args.sessions + 1):
            t0 = time.time()
            start(lib, f"editor-{n}-{uuid.uuid4().hex[:8]}", invite, room, events, keep)
            try:
                wait_for(events, ROOM_JOINED, t0 + args.timeout)
                ev = wait_for(events, PEER_CONNECTED, t0 + args.timeout)
                print(f"session {n}: joined and connected to {ev[2]} in {time.time() - t0:.1f}s")
            except (RuntimeError, TimeoutError) as err:
                failures += 1
                print(f"session {n}: FAILED ({err})")
            late = late_events(lib, events, args.late_window)
            print(f"session {n}: {len(late)} callback(s) after leave_all_rooms returned"
                  + (f" (code, data, seconds after): {late}" if late else ""))

        # Exit Play Mode while the join is still starting.
        start(lib, f"editor-quick-{uuid.uuid4().hex[:8]}", invite, room, events, keep)
        late = late_events(lib, events, args.late_window)
        print(f"leave during join: {len(late)} callback(s) after leave_all_rooms returned"
              + (f" (code, data, seconds after): {late}" if late else ""))
    finally:
        proc.terminate()
        proc.wait(timeout=10)
    print("OK" if failures == 0 else f"{failures} of {args.sessions} sessions failed")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
