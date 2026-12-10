#!/usr/bin/env python3
"""Stand-in for the Unity side of the check, on the Python wrapper and native engine.

Each session goes like one Play Mode session: new node id, init, join
"text-chat", reply "Unity got: <text>", leave_all_rooms, wait. All sessions run
in one process, the order scripts/play-mode-reentry.py replays.
It does not run any Unity or C# code.
"""
import argparse
import ctypes
import json
import os
import queue
import re
import sys
import time
import uuid

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "wrappers", "python"))

import mist  # noqa: E402

ROOM = "text-chat"


def text(ptr, length):
    return ctypes.string_at(ptr, length).decode("utf-8", "replace") if length else ""


def session(config, timeout, keep, require_loopback):
    events = queue.Queue()

    def on_event(kind, room_ptr, room_len, from_ptr, from_len, data_ptr, data_len):
        events.put((kind, text(from_ptr, from_len), text(data_ptr, data_len)))

    def on_log(level, ptr, length):
        pass

    node = mist.MistNode(str(uuid.uuid4()), config=config)
    keep.append(node)  # keeps its callbacks alive for late engine calls
    node.register_callbacks(on_log, on_event)
    node.init()
    try:
        if require_loopback:
            urls = re.findall(r'(?:stuns?|turns?|wss?|https?):(?://)?([^"/:,\s]+)', node.get_config())
            if any(host != "127.0.0.1" for host in urls):
                raise RuntimeError("effective config has non-loopback URLs")
        node.join_room(ROOM)
        connected = replied = False
        deadline = time.monotonic() + timeout
        while not (connected and replied):
            try:
                kind, sender, data = events.get(timeout=max(0, deadline - time.monotonic()))
            except queue.Empty:
                raise TimeoutError(f"connected={connected} replied={replied}") from None
            if kind == mist.EVENT_ROOM_JOIN_FAILED:
                raise RuntimeError("room join failed")
            if kind == mist.EVENT_PEER_CONNECTED:
                connected = True
            elif kind == mist.EVENT_RAW:
                node.send_message(sender, f"Unity got: {data}".encode(), mist.DELIVERY_RELIABLE, room=ROOM)
                replied = True
        time.sleep(2)  # let the reply leave before the rooms are left
    finally:
        node.leave_all_rooms()


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--config", required=True)
    parser.add_argument("--sessions", type=int, default=1)
    parser.add_argument("--timeout", type=float, default=60)
    parser.add_argument("--wait", type=float, default=6, help="seconds after leaving each session")
    parser.add_argument("--require-loopback", action="store_true")
    args = parser.parse_args()
    with open(args.config, encoding="utf-8") as handle:
        config = json.load(handle)
    keep = []
    for number in range(1, args.sessions + 1):
        session(config, args.timeout, keep, args.require_loopback)
        print(f"fake unity: session {number} replied and left", flush=True)
        time.sleep(args.wait)


if __name__ == "__main__":
    main()
