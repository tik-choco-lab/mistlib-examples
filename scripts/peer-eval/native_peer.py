#!/usr/bin/env python3
"""Native peer driven by JSON lines on stdin; replies and events go to stdout.

Run with `python3 -I`. Protocol lines are prefixed with "@@" so that anything
the engine prints itself is ignored by the runner.
"""
import ctypes
import json
import os
import queue
import sys
import threading
import time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "wrappers", "python"))

import mist  # noqa: E402

# Evaluate another engine build (for example an unreleased one) without replacing
# target/release. Unset, the wrapper loads target/release as usual.
if os.environ.get("MISTLIB_PATH"):
    mist.core.DLL_PATH = os.environ["MISTLIB_PATH"]

out_lock = threading.Lock()
events = queue.Queue()
waiting = {}  # message text -> queue that receives the echo
node = None


def emit(message):
    with out_lock:
        sys.stdout.write("@@" + json.dumps(message) + "\n")
        sys.stdout.flush()


def text(ptr, length):
    return ctypes.string_at(ptr, length).decode("utf-8", "replace") if length else ""


DEBUG = os.environ.get("PEER_EVAL_DEBUG")
T0 = time.perf_counter()


def debug(message):
    if DEBUG:
        with open(DEBUG + "." + str(os.getpid()), "a") as f:
            f.write(f"{time.perf_counter() - T0:9.3f} {message}\n")


def on_log(level, ptr, length):
    debug(f"log{level} {text(ptr, length)}")


def on_event(kind, room_ptr, room_len, from_ptr, from_len, data_ptr, data_len):
    # Engine thread: only copy and enqueue, never call back into the engine here.
    events.put((kind, text(from_ptr, from_len), text(data_ptr, data_len)))
    debug(f"event {kind} {text(from_ptr, from_len)[:12]} {text(data_ptr, data_len)[:20]}")


def dispatch():
    names = {
        mist.EVENT_PEER_CONNECTED: "connected",
        mist.EVENT_PEER_DISCONNECTED: "disconnected",
        mist.EVENT_ROOM_JOINED: "joined",
        mist.EVENT_ROOM_JOIN_FAILED: "join_failed",
        mist.EVENT_ROOM_LEFT: "left",
    }
    while True:
        kind, sender, data = events.get()
        if kind == mist.EVENT_RAW:
            if data.startswith("ping:"):
                node.send_message(sender, ("echo:" + data[5:]).encode(), mist.DELIVERY_RELIABLE)
            elif data.startswith("echo:"):
                target = waiting.get(data[5:])
                if target:
                    target.put((time.perf_counter(), sender))
        elif kind in names:
            emit({"event": names[kind], "peer": sender})


def ping(request):
    body, target = request["body"], request["to"]
    replies = waiting[body] = queue.Queue()
    sent = time.perf_counter()
    node.send_message(target, ("ping:" + body).encode(), mist.DELIVERY_RELIABLE)
    deadline = sent + request["timeoutMs"] / 1000
    try:
        while True:
            received, sender = replies.get(timeout=max(0, deadline - time.perf_counter()))
            if sender == target:
                emit({"id": request["id"], "result": {"rttMs": (received - sent) * 1000}})
                return
    except queue.Empty:
        emit({"id": request["id"], "result": None})
    finally:
        waiting.pop(body, None)


def handle(request):
    global node
    command = request["cmd"]
    debug(f"cmd {command}")
    if command == "versions":
        return {"engine": mist.get_version(), "buildInfo": mist.get_build_info(),
                "pythonWrapper": getattr(mist, "__version__", None),
                "python": sys.version.split()[0]}
    if command == "init":
        node = mist.MistNode(request["nodeId"], config=request["config"])
        node.register_callbacks(on_log, on_event)
        node.init()
        return {"config": node.get_config()}
    if command == "join":
        node.join_room(request["room"])
    elif command == "leave":
        node.leave_all_rooms()
    elif command == "stats":
        return node.get_stats()
    else:
        raise ValueError("unknown command " + command)
    return {}


def main():
    threading.Thread(target=dispatch, daemon=True).start()
    for line in sys.stdin:
        request = json.loads(line)
        if request["cmd"] == "quit":
            break
        if request["cmd"] == "ping":
            threading.Thread(target=ping, args=(request,), daemon=True).start()
            continue
        try:
            emit({"id": request["id"], "result": handle(request)})
        except Exception as error:  # reported to the runner as a trial failure
            emit({"id": request["id"], "error": f"{type(error).__name__}: {error}"})
    if node is not None:
        node.leave_all_rooms()


if __name__ == "__main__":
    main()
