set shell := ["bash", "-c"]

py := "python3"

default:
    @just --list

# --- エンジン成果物の取得 (設定は .env / .env.example を参照) ---

# GitHub リリースから全プラットフォームの成果物を取得する (unzip と curl、または unzip と認証済みの gh が必要)。
fetch version="0.8.0-beta.7":
    ./scripts/sync-mistlib.sh --release {{quote(version)}}

# mistlib-dev からエンジンをビルドして成果物を配置する。
sync:
    ./scripts/sync-mistlib.sh

# ビルドを省略し、既存の成果物をコピーするだけ。
sync-fast:
    MISTLIB_SKIP_BUILD=1 ./scripts/sync-mistlib.sh

# 取得した成果物を削除する (ソースには触れない)。
clean:
    rm -rf target mistlib-wasm wrappers/unity/MistLib/Runtime/Plugins

# --- Web サンプル ---

# Web サンプル用の HTTP サーバーを起動する (ES モジュールのため file:// では動かない)。
serve port="8000":
    @echo "http://localhost:{{port}}/examples/web/index.html"
    @echo "http://localhost:{{port}}/examples/web/media.html"
    @echo "http://localhost:{{port}}/examples/web/optimization_demo.html"
    {{py}} -m http.server {{port}}

# GitHub Pages と同じ構成のサイトを _site に組み立てる。
pages out="_site":
    bash scripts/build-pages.sh {{quote(out)}}

# --- Python サンプル ---

# Python サンプルの依存関係をインストールする。
deps:
    pip install pygame websocket-client python-dotenv pyyaml grpcio grpcio-tools

# 2D 可視化クライアント (GUI)。例: just gui --room demo-room
gui *args:
    {{py}} examples/python/gui_client.py {{args}}

# コンソールクライアント。例: just cli --id node-1
cli *args:
    {{py}} examples/python/cli_client.py {{args}}

# GUI なしのボットとして起動する。
bot *args:
    {{py}} examples/python/gui_client.py --headless {{args}}

# --- gRPC ログ ---

# gRPC ログ収集サーバーを起動する。
log-server port="50051":
    {{py}} examples/python/log/log_server.py --port {{port}}

# log.proto から Python スタブを再生成する (grpcio-tools が必要)。
proto:
    {{py}} -m grpc_tools.protoc -I examples/python/log \
        --python_out=examples/python/log \
        --grpc_python_out=examples/python/log \
        examples/python/log/log.proto

# --- チェック ---

# Python と JavaScript の構文・API チェック、リリーススクリプトのテスト、Skills とガイドの整合チェック。
check:
    {{py}} -m compileall -q examples/python wrappers/python scripts/peer-eval/native_peer.py scripts/unity-check/fake_unity.py
    {{py}} -m unittest discover -s examples/python
    for f in wrappers/web/*.js; do node --check "$f"; done
    node scripts/check-engine-api.mjs --source
    {{py}} -m unittest discover -s wrappers/python/tests
    node --test scripts/publish-web.test.mjs scripts/build-pages.test.mjs scripts/last-room.test.mjs scripts/wait-progress.test.mjs wrappers/web/tests/*.mjs scripts/peer-eval/lib.test.mjs scripts/unity-check/*.test.mjs scripts/check-skills.test.mjs scripts/check-published.test.mjs
    bash scripts/sync-mistlib.test.sh
    @echo "OK"

# ドキュメントが示すバージョンと npm の dist-tag・GitHub リリースが一致するか確かめる (ネットワークが必要)。
check-published:
    node scripts/check-published.mjs

# 未公開の Web 候補とエンジン候補を組にして検査する。npm の未公開版には依存しない (scripts/candidate/README.md)。
# 例: just candidate-check target/engine-dist
candidate-check engine_dir:
    bash scripts/candidate/check.sh {{quote(engine_dir)}}

# Unity Editor で Play Mode を繰り返したときと同じ順序でネイティブエンジンを呼び、再参加と再接続を確かめる。
# 公開 Nostr リレーを使うためインターネット接続が必要 (先に just fetch)。例: just play-mode-check --sessions 5
play-mode-check *args:
    {{py}} -I scripts/play-mode-reentry.py {{args}}

# 初回接続・メッセージ往復・再接続をループバックだけで評価する (先に just fetch。Linux、Node 22、Playwright の Chromium が必要)。
# 例: just peer-eval --pairs web-web --trials 3
peer-eval *args:
    test -d scripts/peer-eval/node_modules || npm ci --prefix scripts/peer-eval
    node scripts/peer-eval/eval.mjs {{args}}

# Unity 検証用のまっさらな Unity 6 プロジェクトを作る (空か未作成のディレクトリのみ)。例: just unity-project /tmp/x
unity-project dir:
    node scripts/unity-check/make-project.mjs {{quote(dir)}}

# Unity 検証のブラウザ側ピア。例: just unity-browser-peer --project /tmp/x --sessions 3 --timeout 900
unity-browser-peer *args:
    test -d scripts/peer-eval/node_modules || npm ci --prefix scripts/peer-eval
    node scripts/unity-check/browser-peer.mjs {{args}}

# Unity なしの自己テスト。ブラウザ側ピアをネイティブエンジンの代役とループバックで試す (先に just fetch)。
unity-check-selftest:
    test -d scripts/peer-eval/node_modules || npm ci --prefix scripts/peer-eval
    node scripts/unity-check/selftest.mjs

# Web ラッパーの beta / stable リリース (npm 公開は CI + 2FA 承認)。例: just publish beta --push
publish *args:
    node scripts/publish-web.mjs {{args}}
