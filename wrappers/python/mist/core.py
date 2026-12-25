import ctypes
import inspect
import os
import sys
import json
import warnings
from typing import Literal, Optional

EVENT_RAW = 0
EVENT_OVERLAY = 1
EVENT_PEER_CONNECTED = 2
EVENT_PEER_DISCONNECTED = 3
EVENT_NEIGHBORS = 4
EVENT_AOI_ENTERED = 5
EVENT_AOI_LEFT = 6
EVENT_NODE_POSITION_UPDATED = 7
EVENT_AOI_NODES = 8
EVENT_ALL_CONNECTIONS_LOST = 9
EVENT_ROOM_JOINED = 10
EVENT_ROOM_JOIN_FAILED = 11
EVENT_ROOM_LEFT = 12

DeliveryMethod = Literal[0, 1, 2, 3]

DELIVERY_RELIABLE: Literal[0] = 0
DELIVERY_UNRELIABLE_ORDERED: Literal[1] = 1
DELIVERY_UNRELIABLE: Literal[2] = 2
# Fully reliable, unordered; falls back to reliable ordered on unsupported peers.
DELIVERY_RELIABLE_UNORDERED: Literal[3] = 3

if sys.platform == "win32":
    lib_name = "mistlib.dll"
elif sys.platform == "darwin":
    lib_name = "libmistlib.dylib"
else:
    lib_name = "libmistlib.so"

release_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../target/release", lib_name))
debug_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../target/debug", lib_name))
if os.path.exists(release_path):
    DLL_PATH = release_path
else:
    DLL_PATH = debug_path

DEFAULT_NOSTR_RELAY_URL = "ws://127.0.0.1:7777"
_REQUIRED_ENGINE_VERSION = "0.8.0-beta.10"


class MistLibNotFoundError(RuntimeError):
    """The native MistLib engine is missing or could not be loaded."""


def _load_library():
    path = os.path.abspath(DLL_PATH)
    version = _REQUIRED_ENGINE_VERSION
    help_text = (
        f"From the repository root, run `just fetch {version}` or "
        f"`./scripts/sync-mistlib.sh --release {version}` without just "
        "(requires `gh` and `unzip`).\n"
        f"Release: https://github.com/tik-choco-lab/mistlib/releases/tag/v{version}"
    )
    if not os.path.exists(DLL_PATH):
        raise MistLibNotFoundError(f"MistLib engine not found at {path}.\n{help_text}")
    try:
        lib = ctypes.CDLL(DLL_PATH)
    except OSError as e:
        raise MistLibNotFoundError(
            f"Could not load the MistLib engine at {path}: {e}\n{help_text}"
        ) from e
    for name in ("get_version", "get_build_info"):
        fn = getattr(lib, name)
        fn.argtypes = [ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t]
        fn.restype = ctypes.c_uint32
    return lib


def _read_build_string(fn):
    required = fn(None, 0)
    buffer = (ctypes.c_uint8 * required)()
    written = fn(buffer, len(buffer))
    if written > len(buffer):
        raise RuntimeError("mistlib build information grew between size query and read")
    return bytes(buffer[:written]).decode('utf-8')


def get_version():
    """Return the loaded native engine version without initializing a node."""
    return _read_build_string(_load_library().get_version)


def get_build_info():
    """Return the loaded native engine's build information as a JSON string."""
    return _read_build_string(_load_library().get_build_info)


# `inviteSalt` and `inviteCode` are deliberately absent: together they derive the
# secret that scopes discovery, so every deployment sharing them shares one
# namespace and one admission secret. Shipping defaults here meant every app
# built from this wrapper inherited the same pair. Callers supply their own --
# _assert_invite_configured refuses to build a config without them.
def default_config():
    return {
        "signaling": {
            "mode": "nostr_auto",
            "nostr": {
                "relays": [DEFAULT_NOSTR_RELAY_URL],
                "discoveryKind": 25049,
                "messageKind": 25050,
                "ttlSeconds": 60,
                "maxClockSkewSeconds": 300,
            },
        },
    }


def _assert_invite_configured(config):
    if config is None:
        return
    signaling = (config or {}).get("signaling") or {}
    if signaling.get("mode", "nostr_auto") not in ("nostr", "nostr_auto", "nostrAuto"):
        return
    nostr = signaling.get("nostr") or {}
    missing = [k for k in ("inviteSalt", "inviteCode") if not nostr.get(k)]
    if not missing:
        return
    raise ValueError(
        "mistlib: signaling.nostr." + " and ".join(missing) + " must be set. "
        "Together they derive the secret that decides who can reach your rooms, "
        "so peers sharing them share a namespace. Pick values unique to your "
        "application, e.g. "
        'MistNode(node_id, config={"signaling": {"mode": "nostr_auto", "nostr": '
        '{"inviteSalt": "my-app", "inviteCode": "a-shared-secret"}}})'
    )

EVENT_CALLBACK = ctypes.CFUNCTYPE(None, ctypes.c_uint32, ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t, ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t)
# v2: same shape as EVENT_CALLBACK, with a room_id (ptr, len) pair inserted
# right after message_type (mirrors the Rust EventCallbackV2 ABI, SPEC-12).
EVENT_CALLBACK_V2 = ctypes.CFUNCTYPE(
    None,
    ctypes.c_uint32,
    ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t,
    ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t,
    ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t,
)
LOG_CALLBACK = ctypes.CFUNCTYPE(None, ctypes.c_uint32, ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t)

# ctypes caches CDLL handles per path (the OS loader dedupes them), so every
# MistNode would otherwise drive the same process-wide Rust engine. Guard
# against a second instance until the first releases via leave_all_rooms().
_active_instance = None

def _adapt_event_callback(event_cb):
    """Wrap a v1-shaped user event_cb so it can be driven by register_event_callback_v2.

    Callbacks written for the v1 signature (event_type, from_ptr, from_len,
    data_ptr, data_len) keep working unmodified; callbacks that also accept
    the room_id (event_type, room_ptr, room_len, from_ptr, from_len,
    data_ptr, data_len) receive it too.
    """
    wants_room = len(inspect.signature(event_cb).parameters) >= 7

    def trampoline(event_type, room_ptr, room_len, from_ptr, from_len, data_ptr, data_len):
        if wants_room:
            event_cb(event_type, room_ptr, room_len, from_ptr, from_len, data_ptr, data_len)
        else:
            event_cb(event_type, from_ptr, from_len, data_ptr, data_len)

    return trampoline

class MistNode:
    def __init__(self, node_id, signaling_url=None, config=None):
        global _active_instance
        if _active_instance is not None:
            raise RuntimeError(
                "mistlib supports one active MistNode per process; call leave_all_rooms() "
                "before initializing another node."
            )

        self.lib = _load_library()
        self.node_id = node_id
        self.signaling_url = signaling_url
        self.config = default_config() if signaling_url is None and config is None else config
        _assert_invite_configured(self.config)

        self.lib.init.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.c_size_t]
        self.lib.init_with_config.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.c_size_t]
        self.lib.init_with_config.restype = ctypes.c_bool
        self.lib.join_room.argtypes = [ctypes.c_char_p, ctypes.c_size_t]
        self.lib.register_log_callback.argtypes = [LOG_CALLBACK]
        self.lib.register_event_callback.argtypes = [EVENT_CALLBACK]
        self.lib.register_event_callback_v2.argtypes = [EVENT_CALLBACK_V2]
        self.lib.update_position.argtypes = [ctypes.c_float, ctypes.c_float, ctypes.c_float]
        self.lib.update_position_in_room.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_float, ctypes.c_float, ctypes.c_float]
        self.lib.send_message.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.c_size_t, ctypes.c_uint32]
        self.lib.send_message_in_room.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.c_size_t, ctypes.c_uint32]
        self.lib.leave_all_rooms.argtypes = []
        self.lib.leave_all_rooms.restype = None
        # Native 0.7 still uses leave_room_id for per-room leave.
        self.lib.leave_room_id.argtypes = [ctypes.c_char_p, ctypes.c_size_t]
        self.lib.leave_room_id.restype = None
        self.lib.get_stats.argtypes = [ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t]
        self.lib.get_stats.restype = ctypes.c_uint32
        self.lib.get_config.argtypes = [ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t]
        self.lib.get_config.restype = ctypes.c_uint32
        self.lib.set_config.argtypes = [ctypes.c_char_p, ctypes.c_size_t]
        self.lib.storage_add.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.c_size_t, ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t]
        self.lib.storage_add.restype = ctypes.c_uint32
        self.lib.storage_add_at.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p, ctypes.c_size_t, ctypes.c_float, ctypes.c_float, ctypes.c_float, ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t]
        self.lib.storage_add_at.restype = ctypes.c_uint32
        self.lib.storage_get.argtypes = [ctypes.c_char_p, ctypes.c_size_t, ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t]
        self.lib.storage_get.restype = ctypes.c_uint32
        for name in ("init", "join_room", "register_log_callback", "register_event_callback",
                     "register_event_callback_v2", "update_position", "update_position_in_room",
                     "send_message", "send_message_in_room", "set_config"):
            getattr(self.lib, name).restype = None

        _active_instance = self

    def register_callbacks(self, log_cb, event_cb):
        self._log_cb_ref = LOG_CALLBACK(log_cb)
        self._event_cb_ref = EVENT_CALLBACK_V2(_adapt_event_callback(event_cb))
        self.lib.register_log_callback(self._log_cb_ref)
        self.lib.register_event_callback_v2(self._event_cb_ref)

    def init(self):
        id_bytes = self.node_id.encode('utf-8')
        if self.config is not None:
            config_bytes = self._encode_config(self.config)
            ok = self.lib.init_with_config(id_bytes, len(id_bytes), config_bytes, len(config_bytes))
            if not ok:
                raise RuntimeError("mistlib rejected config")
            return
        signaling_url = self._encode_text(self.signaling_url)
        self.lib.init(id_bytes, len(id_bytes), signaling_url, len(signaling_url))

    def join_room(self, room_id):
        # Callable multiple times with different room_ids; re-joining the
        # same room is an idempotent re-announce.
        room_bytes = room_id.encode('utf-8')
        self.lib.join_room(room_bytes, len(room_bytes))

    def update_position(self, x, y, z=0.0, room=None):
        if room is not None:
            room_bytes = room.encode('utf-8')
            self.lib.update_position_in_room(room_bytes, len(room_bytes), float(x), float(y), float(z))
            return
        self.lib.update_position(float(x), float(y), float(z))

    def send_message(self, to_id: Optional[str], payload: bytes,
                     delivery: DeliveryMethod = DELIVERY_UNRELIABLE,
                     room: Optional[str] = None) -> None:
        """Send bytes using a delivery code (defaults to 2, Unreliable).

        0 = ReliableOrdered, 1 = UnreliableOrdered, 2 = Unreliable,
        3 = ReliableUnordered (fully reliable without ordering guarantees).
        Code 3 falls back to the reliable ordered channel when the peer lacks support.
        """
        to_id_bytes = to_id.encode('utf-8') if to_id else b""
        if room is not None:
            room_bytes = room.encode('utf-8')
            self.lib.send_message_in_room(room_bytes, len(room_bytes), to_id_bytes, len(to_id_bytes), payload, len(payload), delivery)
            return
        self.lib.send_message(to_id_bytes, len(to_id_bytes), payload, len(payload), delivery)

    def leave_room(self, room=None):
        """Leave one room. Omitting room is deprecated; use leave_all_rooms()."""
        if room is None:
            warnings.warn(
                "leave_room() without a room is deprecated; use leave_all_rooms().",
                DeprecationWarning,
                stacklevel=2,
            )
            return self.leave_all_rooms()
        room_bytes = room.encode('utf-8')
        self.lib.leave_room_id(room_bytes, len(room_bytes))

    def leave_room_id(self, room_id):
        """Deprecated alias for leave_room(room)."""
        warnings.warn(
            "leave_room_id() is deprecated; use leave_room(room).",
            DeprecationWarning,
            stacklevel=2,
        )
        return self.leave_room(room_id)

    def leave_all_rooms(self):
        """Leave all rooms and release this process's engine."""
        global _active_instance
        self.lib.leave_all_rooms()
        if _active_instance is self:
            _active_instance = None

    def get_version(self):
        """Return the loaded native engine version."""
        return _read_build_string(self.lib.get_version)

    def get_build_info(self):
        """Return the loaded native engine's build information as a JSON string."""
        return _read_build_string(self.lib.get_build_info)

    def storage_add(self, name, data):
        return self._storage_add(name, data)

    def storage_add_at(self, name, data, x, y, z):
        return self._storage_add(name, data, (float(x), float(y), float(z)))

    def _storage_add(self, name, data, position=None):
        name_bytes = name.encode('utf-8')
        buffer = (ctypes.c_uint8 * 256)()
        args = (name_bytes, len(name_bytes), data, len(data))
        if position is None:
            written = self.lib.storage_add(*args, buffer, len(buffer))
        else:
            written = self.lib.storage_add_at(*args, *position, buffer, len(buffer))
        if written == 0 or written > len(buffer):
            raise RuntimeError("mistlib storage add failed")
        return bytes(buffer[:written]).decode('utf-8')

    def storage_get(self, cid):
        cid_bytes = cid.encode('utf-8')
        required = self.lib.storage_get(cid_bytes, len(cid_bytes), None, 0)
        if required == 0:
            return None
        buffer = (ctypes.c_uint8 * required)()
        written = self.lib.storage_get(cid_bytes, len(cid_bytes), buffer, len(buffer))
        if written == 0 or written > len(buffer):
            return None
        return bytes(buffer[:written])

    def get_stats(self):
        buffer = (ctypes.c_uint8 * 65536)()
        written = self.lib.get_stats(buffer, len(buffer))
        if written > 0:
            return ctypes.string_at(buffer, written).decode('utf-8')
        return "{}"

    def get_config(self):
        buffer = (ctypes.c_uint8 * 4096)()
        written = self.lib.get_config(buffer, len(buffer))
        if written > 0:
            return ctypes.string_at(buffer, written).decode('utf-8')
        return "{}"

    def set_config(self, config):
        data = self._encode_config(config)
        self.lib.set_config(data, len(data))

    @staticmethod
    def _encode_config(config):
        if isinstance(config, dict):
            return json.dumps(config).encode('utf-8')
        if isinstance(config, str):
            return config.encode('utf-8')
        if isinstance(config, (bytes, bytearray)):
            return bytes(config)
        raise TypeError("config must be dict, str, bytes, or bytearray")

    @staticmethod
    def _encode_text(value):
        if isinstance(value, str):
            return value.encode('utf-8')
        if isinstance(value, (bytes, bytearray)):
            return bytes(value)
        raise TypeError("value must be str, bytes, or bytearray")
