"""Native 0.7 metadata and storage ABI tests without loading an engine."""

import ctypes
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import mist


def output_function(value):
    data = value.encode('utf-8')

    def read(buffer, size):
        if size >= len(data):
            ctypes.memmove(buffer, data, len(data))
        return len(data)

    return Mock(side_effect=read)


class EngineApiTests(unittest.TestCase):
    def setUp(self):
        self.node = mist.MistNode.__new__(mist.MistNode)
        self.node.lib = Mock()

    def test_missing_engine_reports_path_and_fetch_command(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory, mist.core.lib_name)
            with patch('mist.core.DLL_PATH', path), patch('mist.core.ctypes.CDLL') as load:
                with self.assertRaises(mist.MistLibNotFoundError) as raised:
                    mist.get_version()
            load.assert_not_called()
        self.assertIn(str(path), str(raised.exception))
        self.assertIn('just fetch', str(raised.exception))

    def test_unloadable_engine_preserves_loader_error(self):
        error = OSError('wrong architecture')
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory, mist.core.lib_name)
            path.touch()
            with patch('mist.core.DLL_PATH', path), patch('mist.core.ctypes.CDLL', side_effect=error):
                with self.assertRaises(mist.MistLibNotFoundError) as raised:
                    mist.get_build_info()
        self.assertIn(str(path), str(raised.exception))
        self.assertIn(str(error), str(raised.exception))
        self.assertIs(raised.exception.__cause__, error)

    def test_metadata_queries_size_then_reads_exact_utf8_bytes(self):
        info = json.dumps({'version': '0.8.0-beta.10', 'target': '日本語', 'extra': 'x' * 8192}, ensure_ascii=False)
        for name, value in [('get_version', '0.8.0-beta.10'), ('get_build_info', info)]:
            with self.subTest(name=name):
                fn = output_function(value)
                setattr(self.node.lib, name, fn)
                self.assertEqual(getattr(self.node, name)(), value)
                self.assertEqual(fn.call_args_list[0].args, (None, 0))
                self.assertEqual(fn.call_args_list[1].args[1], len(value.encode('utf-8')))
                self.assertEqual(fn.call_count, 2)

    def test_module_metadata_does_not_create_a_node(self):
        lib = self.node.lib
        lib.get_version = output_function('0.8.0-beta.10')
        lib.get_build_info = output_function('{"version":"0.8.0-beta.10"}')
        with patch('mist.core.os.path.exists', return_value=True), \
             patch('mist.core.ctypes.CDLL', return_value=lib), \
             patch('mist.core._active_instance', None):
            self.assertEqual(mist.get_version(), '0.8.0-beta.10')
            self.assertEqual(json.loads(mist.get_build_info()), {'version': '0.8.0-beta.10'})
            self.assertIsNone(mist.core._active_instance)
        for fn in (lib.get_version, lib.get_build_info):
            self.assertEqual(fn.argtypes, [ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t])
            self.assertEqual(fn.restype, ctypes.c_uint32)
        lib.init.assert_not_called()
        lib.init_with_config.assert_not_called()

    def test_metadata_does_not_read_beyond_allocated_buffer(self):
        self.node.lib.get_build_info.side_effect = [2, 100]
        with self.assertRaisesRegex(RuntimeError, 'grew'):
            self.node.get_build_info()

    def test_storage_size_query_and_binary_data(self):
        def read(cid, cid_len, buffer, size):
            self.assertEqual((cid, cid_len), (b'cid', 3))
            if size >= 3:
                ctypes.memmove(buffer, b'\x00\xff\x01', 3)
            return 3

        self.node.lib.storage_get.side_effect = read
        self.assertEqual(self.node.storage_get('cid'), b'\x00\xff\x01')
        self.assertEqual(self.node.lib.storage_get.call_args_list[0].args, (b'cid', 3, None, 0))
        self.node.lib.storage_get.side_effect = [2, 3]
        self.assertIsNone(self.node.storage_get('cid'))
        self.node.lib.storage_get.side_effect = [0]
        self.assertIsNone(self.node.storage_get('cid'))

    def test_storage_add_at_argument_order_and_failure(self):
        def add(name, name_len, data, data_len, x, y, z, buffer, size):
            self.assertEqual((name, name_len, data, data_len, x, y, z),
                             ('名前'.encode(), 6, b'\x00\xff', 2, 1.0, 2.0, 3.0))
            ctypes.memmove(buffer, b'cid', 3)
            return 3

        self.node.lib.storage_add_at.side_effect = add
        self.assertEqual(self.node.storage_add_at('名前', b'\x00\xff', 1, 2, 3), 'cid')
        self.node.lib.storage_add.return_value = 0
        with self.assertRaises(RuntimeError):
            self.node.storage_add('name', b'data')


class EventTests(unittest.TestCase):
    def test_public_event_table(self):
        names = [
            'RAW', 'OVERLAY', 'PEER_CONNECTED', 'PEER_DISCONNECTED', 'NEIGHBORS',
            'AOI_ENTERED', 'AOI_LEFT', 'NODE_POSITION_UPDATED', 'AOI_NODES',
            'ALL_CONNECTIONS_LOST', 'ROOM_JOINED', 'ROOM_JOIN_FAILED', 'ROOM_LEFT',
        ]
        self.assertEqual(
            {name: value for name, value in vars(mist).items() if name.startswith('EVENT_')
             and isinstance(value, int)},
            {'EVENT_' + name: code for code, name in enumerate(names)},
        )
        self.assertFalse(hasattr(mist, 'EVENT_JOIN'))
        self.assertFalse(hasattr(mist, 'EVENT_LEAVE'))

    def test_native_v2_callbacks_preserve_room_and_payload(self):
        node = mist.MistNode.__new__(mist.MistNode)
        node.lib = Mock()
        received = []

        def on_event(code, room, room_len, sender, sender_len, data, data_len):
            received.append((code, ctypes.string_at(room, room_len),
                             ctypes.string_at(sender, sender_len),
                             ctypes.string_at(data, data_len)))

        node.register_callbacks(lambda level, data, size: None, on_event)
        callback = node.lib.register_event_callback_v2.call_args.args[0]
        events = [
            (2, b'peer', b'joined'), (3, b'peer', b'left'),
            (5, b'peer', b'entered'), (6, b'peer', b'left'),
            (7, b'peer', b'{"x":1,"y":2,"z":3}'),
            (9, b'self', b'{"reason":"allConnectionsLost","connectedCount":0}'),
            (10, b'', b''), (11, b'', b'join cancelled'), (12, b'', b''),
        ]
        for code, sender, payload in events:
            buffers = [(ctypes.c_uint8 * len(value)).from_buffer_copy(value)
                       for value in (b'room-1', sender, payload)]
            callback(code, buffers[0], 6, buffers[1], len(sender), buffers[2], len(payload))
        self.assertEqual(received, [(code, b'room-1', sender, payload)
                                   for code, sender, payload in events])


if __name__ == '__main__':
    unittest.main()
