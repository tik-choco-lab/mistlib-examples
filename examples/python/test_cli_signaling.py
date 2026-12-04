import io
import os
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

from cli_client import print_signaling, resolve_signaling


class CliSignalingTests(unittest.TestCase):
    def test_flag_env_default_precedence(self):
        with patch.dict(os.environ, {}, clear=True):
            _, config = resolve_signaling([])
            self.assertEqual(config["signaling"]["mode"], "nostr_auto")
            nostr = config["signaling"]["nostr"]
            self.assertEqual(nostr["relays"], ["ws://127.0.0.1:7777"])
            self.assertEqual(nostr["relayListUrl"], "https://data.tik-choco.com/server/relays.json")
            self.assertEqual(nostr["inviteSalt"], "mistlib-example-python")
            self.assertEqual(nostr["inviteCode"], "public-demo")

        with patch.dict(os.environ, {
            "MIST_RELAYS": "wss://one.example, wss://two.example",
            "MIST_INVITE_SALT": "env-salt",
            "MIST_INVITE_CODE": "env-code",
        }):
            _, config = resolve_signaling([])
            nostr = config["signaling"]["nostr"]
            self.assertEqual(nostr["relays"], ["wss://one.example", "wss://two.example"])
            self.assertNotIn("relayListUrl", nostr)
            self.assertEqual(nostr["inviteSalt"], "env-salt")
            self.assertEqual(nostr["inviteCode"], "env-code")

            _, config = resolve_signaling([
                "--relay", "wss://three.example", "--relay", "wss://four.example",
                "--invite-salt", "flag-salt", "--invite-code", "flag-code",
            ])
            nostr = config["signaling"]["nostr"]
            self.assertEqual(nostr["relays"], ["wss://three.example", "wss://four.example"])
            self.assertNotIn("relayListUrl", nostr)
            self.assertEqual(nostr["inviteSalt"], "flag-salt")
            self.assertEqual(nostr["inviteCode"], "flag-code")

            _, config = resolve_signaling(["--remote-relays"])
            nostr = config["signaling"]["nostr"]
            self.assertEqual(nostr["relays"], [])
            self.assertNotIn("relayListUrl", nostr)

    def test_startup_describes_default_fallback(self):
        with patch.dict(os.environ, {}, clear=True):
            args, config = resolve_signaling([])

        output = io.StringIO()
        with redirect_stdout(output):
            print_signaling(args, config)
        self.assertIn("ws://127.0.0.1:7777 (falls back to public relays)", output.getvalue())
        self.assertNotIn("Use --remote-relays", output.getvalue())

    def test_startup_masks_invite_code_and_explains_loopback(self):
        with patch.dict(os.environ, {}, clear=True):
            args, config = resolve_signaling([
                "--relay", "ws://localhost:7777", "--relay", "ws://[::1]:7777",
                "--invite-salt", "shared-salt", "--invite-code", "secret-code",
            ])

        output = io.StringIO()
        with redirect_stdout(output):
            print_signaling(args, config)
        summary = output.getvalue()
        self.assertNotIn("secret-code", summary)
        for expected in ("se***", "shared-salt", "nostr_auto", "ws://[::1]:7777", "--remote-relays"):
            self.assertIn(expected, summary)

    def test_first_connection_and_startup_timeout(self):
        from types import SimpleNamespace
        from unittest.mock import Mock

        from cli_client import run_cli

        for connect_at in (1, 32, None):
            with self.subTest(connect_at=connect_at):
                client = Mock(
                    connected_nodes=set(),
                    neighbor_nodes=set(),
                    local_transform=SimpleNamespace(position=(0, 0)),
                )

                def tick():
                    if client.tick.call_count == connect_at:
                        client.connected_nodes.add("other-peer")
                    if client.tick.call_count == 35:
                        raise KeyboardInterrupt

                client.tick.side_effect = tick
                output = io.StringIO()
                with (
                    patch("cli_client.resolve_signaling",
                          return_value=(SimpleNamespace(id="peer", room="room", signaling="custom"), None)),
                    patch.dict("sys.modules", {"client": SimpleNamespace(MistClient=Mock(return_value=client))}),
                    patch("cli_client.time.monotonic", side_effect=range(35)),
                    patch("cli_client.time.sleep"),
                    redirect_stdout(output),
                ):
                    run_cli()

                summary = output.getvalue()
                self.assertEqual(summary.count("Connected to other-peer"), int(connect_at is not None))
                self.assertEqual(summary.count("No peer connected after 30 seconds"), int(connect_at != 1))
                if connect_at != 1:
                    for hint in ("same room and invite code", "--remote-relays", "TURN relay"):
                        self.assertEqual(summary.count(hint), 1)
                client.leave_all_rooms.assert_called_once()
