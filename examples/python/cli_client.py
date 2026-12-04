import os
import time
from ipaddress import ip_address
from urllib.parse import urlsplit

from utils import demo_node_config, initialize_config, setup_mist_path


def add_signaling_options(parser, nostr):
    relays = parser.add_mutually_exclusive_group()
    relays.add_argument("--relay", action="append", default=[], metavar="URL",
                        help="Use this Nostr relay (repeatable, overrides MIST_RELAYS)")
    relays.add_argument("--remote-relays", action="store_true",
                        help="Fetch the engine's default Nostr relay list")
    parser.add_argument("--invite-salt", default=os.getenv("MIST_INVITE_SALT", nostr["inviteSalt"]),
                        help="Nostr invite salt (overrides MIST_INVITE_SALT)")
    parser.add_argument("--invite-code", default=os.getenv("MIST_INVITE_CODE", nostr["inviteCode"]),
                        help="Nostr invite code (overrides MIST_INVITE_CODE)")


def resolve_signaling(argv=None):
    setup_mist_path()
    config = demo_node_config()
    nostr = config["signaling"]["nostr"]
    args = initialize_config(description="MistLib CLI Client", argv=argv,
                             configure_parser=lambda parser: add_signaling_options(parser, nostr))
    if (getattr(args, "signaling", None) or "").strip():
        return args, None

    if args.remote_relays:
        relays = []
    elif args.relay:
        relays = args.relay
    elif "MIST_RELAYS" in os.environ:
        relays = [url for part in os.environ["MIST_RELAYS"].split(",")
                  if (url := part.strip())]
    else:
        relays = None
    if relays is not None:
        nostr["relays"] = relays
        del nostr["relayListUrl"]
    nostr.update(inviteSalt=args.invite_salt, inviteCode=args.invite_code)
    return args, config


def is_loopback_relay(url):
    try:
        host = urlsplit(url).hostname
        return host == "localhost" or (host is not None and ip_address(host).is_loopback)
    except ValueError:
        return False


def print_signaling(args, config):
    if config is None:
        print(f"[*] Signaling: custom (--signaling)\n    Relays: {args.signaling}\n"
              "    Invite salt and code: not applicable")
        return

    signaling = config["signaling"]
    nostr = signaling["nostr"]
    relays = nostr["relays"]
    relay_summary = ", ".join(relays) or "engine default list (fetched at startup)"
    if nostr.get("relayListUrl"):
        relay_summary += " (falls back to public relays)"
    code = nostr["inviteCode"]
    masked_code = f"{code[:2]}***" if len(code) > 2 else "***"
    print(f"[*] Signaling: {signaling['mode']}\n"
          f"    Relays: {relay_summary}\n"
          f"    Invite salt: {nostr['inviteSalt']} | Invite code: {masked_code}")
    if relays and not nostr.get("relayListUrl") and all(map(is_loopback_relay, relays)):
        print("    Peers on other PCs need the same relay. Use --remote-relays to meet them through public relays.")


def run_cli():
    args, node_config = resolve_signaling()
    from client import MistClient

    print(f"[*] Starting CLI Client: {args.id} in room: {args.room}")
    print_signaling(args, node_config)
    client = MistClient(args)
    started_at = time.monotonic()
    client.start(node_config=node_config)

    try:
        print("[*] Client running. Press Ctrl+C to stop.")
        last_print = float("-inf")
        connected_once = False
        printed_help = False
        while True:
            client.tick()
            now = time.monotonic()
            if client.connected_nodes and not connected_once:
                print(f"[*] Connected to {min(client.connected_nodes)}", flush=True)
                connected_once = True
            if not connected_once and not printed_help and now - started_at >= 30:
                print(
                    "[*] No peer connected after 30 seconds. Check the following:\n"
                    "    - Use the same room and invite code on both clients.\n"
                    "    - Pass --remote-relays on both clients when using the public relay list.\n"
                    "    - Corporate or mobile networks may need a TURN relay when a direct connection fails.",
                    flush=True,
                )
                printed_help = True
            if now - last_print >= 5.0:
                pos = client.local_transform.position
                print(f"[Status] Pos:({pos[0]:.1f}, {pos[1]:.1f}) | Conn:{len(client.connected_nodes)} | Neighbors:{len(client.neighbor_nodes)}")
                last_print = now

            time.sleep(0.1)
    except KeyboardInterrupt:
        print("\n[*] Stopping...")
    finally:
        client.leave_all_rooms()

if __name__ == "__main__":
    run_cli()
