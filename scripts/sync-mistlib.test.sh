#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
bash_path="$(command -v bash)"
fixture="$(mktemp -d)"
trap 'rm -rf "$fixture"' EXIT
mkdir -p "$fixture/bin" "$fixture/scripts"
cp "$script_dir/sync-mistlib.sh" "$fixture/scripts/"
ln -s "$(command -v dirname)" "$fixture/bin/dirname"

expect_failure() {
    if PATH="$fixture/bin" "$bash_path" "$fixture/scripts/sync-mistlib.sh" --release 0.8.0-beta.6 \
        >"$fixture/stdout" 2>"$fixture/stderr"; then
        printf '%s\n' 'Expected release preflight to fail' >&2
        exit 1
    fi
    local message
    for message in "$@"; do
        if ! grep -Fq "$message" "$fixture/stderr"; then
            cat "$fixture/stderr" >&2
            printf 'Missing diagnostic: %s\n' "$message" >&2
            exit 1
        fi
    done
    [ ! -s "$fixture/stdout" ]
    [ "$(wc -l < "$fixture/stderr")" -eq "$#" ]
}

expect_failure 'sync-mistlib: GitHub CLI (gh) is required. Install it from https://cli.github.com/' \
    'sync-mistlib: unzip is required. Run sudo apt install unzip, sudo dnf install unzip, or brew install unzip'

printf '#!%s\nexit 1\n' "$bash_path" >"$fixture/bin/gh"
chmod +x "$fixture/bin/gh"
expect_failure 'sync-mistlib: unzip is required.'

printf '#!%s\nexit 0\n' "$bash_path" >"$fixture/bin/unzip"
chmod +x "$fixture/bin/unzip"
expect_failure 'sync-mistlib: GitHub CLI authentication failed. Run gh auth login'
