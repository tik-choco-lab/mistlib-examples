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
    if PATH="$fixture/bin" "$bash_path" "$fixture/scripts/sync-mistlib.sh" --release 0.8.0-beta.10 \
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


expect_failure 'sync-mistlib: Install curl' 'sync-mistlib: unzip is required.'

for utility in unzip mktemp rm mkdir cp grep; do
    ln -s "$(command -v "$utility")" "$fixture/bin/$utility"
done

printf '#!%s\n[[ "$*" == "auth status --hostname github.com" ]] && exit 1\nexit 2\n' \
    "$bash_path" >"$fixture/bin/gh"
chmod +x "$fixture/bin/gh"
expect_failure 'sync-mistlib: Install curl'
mv "$fixture/bin/gh" "$fixture/gh"

python3 - "$fixture" <<'PY_FIXTURE'
import sys
from pathlib import Path
from zipfile import ZipFile

root = Path(sys.argv[1])
for platform, library in (
    ("linux-x86_64", "libmistlib.so"),
    ("windows-x86_64", "mistlib.dll"),
    ("macos-aarch64", "libmistlib.dylib"),
):
    with ZipFile(root / f"mistlib-native-{platform}-v0.8.0-beta.10.zip", "w") as archive:
        archive.writestr(library, platform)
with ZipFile(root / "mistlib-wasm-v0.8.0-beta.10.zip", "w") as archive:
    archive.writestr("pkg/package.json", '{"version": "0.8.0-beta.10"}')
    archive.writestr("pkg/mistlib_wasm_bg.wasm", "")
    archive.writestr("pkg/mistlib_wasm.js", "\n".join(
        f"export function {name}() {{}}"
        for name in ("get_version", "get_build_info", "leave_all_rooms")
    ))
PY_FIXTURE

printf '#!%s\n' "$bash_path" >"$fixture/bin/curl"
cat >>"$fixture/bin/curl" <<'CURL'
set -eu
[[ "$#" -eq 7 && "$1 $2 $3 $4 $5" == "--fail --location --silent --show-error --output" ]]
asset="${6##*/}"
[[ "$7" == "https://github.com/tik-choco-lab/mistlib/releases/download/v0.8.0-beta.10/$asset" ]]
cp "$FIXTURE_ROOT/$asset" "$6"
printf '%s\n' "$asset" >>"$FIXTURE_ROOT/downloads"
CURL
chmod +x "$fixture/bin/curl"

expect_download() {
    : >"$fixture/downloads"
    FIXTURE_ROOT="$fixture" PATH="$fixture/bin" "$bash_path" \
        "$fixture/scripts/sync-mistlib.sh" --release 0.8.0-beta.10 >"$fixture/stdout"
    [ "$(wc -l < "$fixture/downloads")" -eq 4 ]
    for library in libmistlib.so mistlib.dll libmistlib.dylib; do
        [ -s "$fixture/target/release/$library" ]
    done
    [ -f "$fixture/mistlib-wasm/pkg/mistlib_wasm_bg.wasm" ]
}
expect_download
mv "$fixture/gh" "$fixture/bin/gh"
expect_download
