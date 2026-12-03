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
            nostr = config["signaling"]["nostr"]
            self.assertEqual(nostr["relays"], ["ws://127.0.0.1:7777"])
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
            self.assertEqual(nostr["inviteSalt"], "env-salt")
            self.assertEqual(nostr["inviteCode"], "env-code")

            _, config = resolve_signaling([
                "--relay", "wss://three.example", "--relay", "wss://four.example",
                "--invite-salt", "flag-salt", "--invite-code", "flag-code",
            ])
            nostr = config["signaling"]["nostr"]
            self.assertEqual(nostr["relays"], ["wss://three.example", "wss://four.example"])
            self.assertEqual(nostr["inviteSalt"], "flag-salt")
            self.assertEqual(nostr["inviteCode"], "flag-code")

            _, config = resolve_signaling(["--remote-relays"])
            self.assertEqual(config["signaling"]["nostr"]["relays"], [])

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
