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
        nostr["relays"] = []
    elif args.relay:
        nostr["relays"] = args.relay
    elif "MIST_RELAYS" in os.environ:
        nostr["relays"] = [url for part in os.environ["MIST_RELAYS"].split(",")
                           if (url := part.strip())]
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
    code = nostr["inviteCode"]
    masked_code = f"{code[:2]}***" if len(code) > 2 else "***"
    print(f"[*] Signaling: {signaling['mode']}\n"
          f"    Relays: {', '.join(relays) or 'engine default list (fetched at startup)'}\n"
          f"    Invite salt: {nostr['inviteSalt']} | Invite code: {masked_code}")
    if relays and all(map(is_loopback_relay, relays)):
        print("    Peers on other PCs need the same relay. Use --remote-relays to meet them through public relays.")


def run_cli():
    args, node_config = resolve_signaling()
    from client import MistClient

    print(f"[*] Starting CLI Client: {args.id} in room: {args.room}")
    print_signaling(args, node_config)
    client = MistClient(args)
    client.start(node_config=node_config)

    try:
        print("[*] Client running. Press Ctrl+C to stop.")
        last_print = 0
        while True:
            client.tick()
            if time.time() - last_print > 5.0:
                pos = client.local_transform.position
                print(f"[Status] Pos:({pos[0]:.1f}, {pos[1]:.1f}) | Conn:{len(client.connected_nodes)} | Neighbors:{len(client.neighbor_nodes)}")
                last_print = time.time()

            time.sleep(0.1)
    except KeyboardInterrupt:
        print("\n[*] Stopping...")
    finally:
        client.leave_all_rooms()

if __name__ == "__main__":
    run_cli()
