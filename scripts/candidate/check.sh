#!/usr/bin/env bash
#
# 未公開の Web 候補とエンジン候補を組にして検査する。npm の未公開版には依存しない。
# 手順と、公開後にしか確認できない項目は README.md を参照。
#
#   scripts/candidate/check.sh <エンジンの配布物のディレクトリ>
#
# 候補は target/candidate に作る。このリポジトリの作業ツリーと固定版は変えない。

set -euo pipefail

# 候補 = このツリー + CANDIDATE の変更 + web.patch
CANDIDATE=8a3355ffab0db853f4734ecbbc2746841b9b2ff1
CANDIDATE_REF=refs/heads/release-prep/web-engine-beta.8

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
TREE="$ROOT/target/candidate"

log() { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
die() { printf '\033[1;31mエラー:\033[0m %s\n' "$*" >&2; exit 1; }

[ "$#" -eq 1 ] || die "使い方: $0 <エンジンの配布物のディレクトリ>"
[ -d "$1" ] || die "ディレクトリがありません: $1"
engine_dir="$(cd "$1" && pwd)"
command -v unzip >/dev/null 2>&1 || die "unzip が必要です"

log "候補のツリーを作成: target/candidate"
git -C "$ROOT" cat-file -e "$CANDIDATE^{commit}" 2>/dev/null \
    || git -C "$ROOT" fetch --quiet origin "$CANDIDATE_REF" \
    || die "候補 $CANDIDATE を取得できません"
base="$(git -C "$ROOT" merge-base HEAD "$CANDIDATE")"
[ "$base" != "$CANDIDATE" ] || die "候補 $CANDIDATE は取り込み済みです。この手順は不要です"
rm -rf "$TREE"
git clone --quiet --shared "$ROOT" "$TREE"
# 追跡中のファイルの未コミットの変更も検査に含める。
git -C "$ROOT" diff --binary HEAD | git -C "$TREE" apply --index --allow-empty
git -C "$ROOT" diff --binary "$base" "$CANDIDATE" | git -C "$TREE" apply --3way
git -C "$TREE" apply --3way "$HERE/web.patch"

cd "$TREE"
version="$(node -p 'require("./scripts/engine-api.json").engineVersion')"
engine_tgz="$engine_dir/tik-choco-mistlib-$version.tgz"
wasm_zip="$engine_dir/mistlib-wasm-v$version.zip"
native_zip="$engine_dir/mistlib-native-linux-x86_64-v$version.zip"

log "エンジン $version の配布物を照合"
node - "$engine_dir" "$version" <<'NODE'
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const [dir, version] = process.argv.slice(2);
const commits = new Set();
for (const id of ['wasm', 'native-linux-x86_64']) {
    const manifest = JSON.parse(readFileSync(join(dir, `candidate-${id}.json`), 'utf8'));
    if (manifest.version !== version) throw new Error(`candidate-${id}.json: ${manifest.version}, expected ${version}`);
    commits.add(manifest.commit);
    for (const [file, expected] of Object.entries(manifest.files)) {
        const actual = createHash('sha256').update(readFileSync(join(dir, file))).digest('hex');
        if (actual !== expected) throw new Error(`${file}: sha256 does not match candidate-${id}.json`);
        console.log(`${actual}  ${file}`);
    }
}
if (commits.size !== 1) throw new Error(`artifacts come from different commits: ${[...commits].join(', ')}`);
console.log(`engine commit ${[...commits][0]}`);
NODE
mkdir -p mistlib-wasm target/release target/pack
unzip -q "$wasm_zip" 'pkg/*' -d mistlib-wasm
unzip -q "$native_zip" libmistlib.so -d target/release
# npm に出す tarball と、下の接続評価が読み込む wasm が同じ内容であること。
tar -xzf "$engine_tgz" -C target/pack
diff -r target/pack/package mistlib-wasm/pkg

log "just check"
just check

log "Web ラッパーとエンジンの tarball を空のプロジェクトへ同時に導入 (npm はオフライン)"
npm pack --silent --pack-destination target/pack ./wrappers/web
node scripts/check-engine-api.mjs "$version" "$engine_tgz" target/pack/tik-choco-mistlib-web-*.tgz

log "ループバックの接続評価"
just peer-eval --trials 1

log "公開前の検査に合格。公開後の検査は scripts/candidate/README.md を参照"
