// Checks the GitHub Pages site that scripts/build-pages.sh assembles:
// the published demo URLs answer with HTTP 200 under the project path,
// and every relative link and script on the site points to a published file.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const prefix = '/mistlib-examples/';
let tmp, site;

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain' };

// A minimal stand-in for Pages: serves the site under the project path,
// and maps directory URLs to their index.html.
function serve(dir) {
  return http.createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (!pathname.startsWith(prefix)) { res.writeHead(404).end(); return; }
    let file = path.join(dir, decodeURIComponent(pathname.slice(prefix.length)));
    if (!file.startsWith(dir)) { res.writeHead(404).end(); return; }
    if (pathname.endsWith('/')) file = path.join(file, 'index.html');
    fs.readFile(file, (error, body) => {
      if (error) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(body);
    });
  });
}

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-'));
  site = path.join(tmp, 'site');
  execFileSync('bash', [path.join(root, 'scripts/build-pages.sh'), site], { stdio: 'inherit' });
});

after(() => {
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
});

test('published demo URLs answer with HTTP 200', async (t) => {
  const server = serve(site);
  t.after(() => server.close());
  await once(server.listen(0, '127.0.0.1'), 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  for (const page of [
    '',
    'examples/web/demos.html',
    'examples/web/game/',
    'examples/web/p2p-multiplayer.html',
    'examples/web/tutorial/',
    'llms.txt',
  ]) {
    const response = await fetch(`${origin}${prefix}${page}`);
    assert.equal(response.status, 200, `${prefix}${page}`);
  }
});

test('the site root shows the demo chooser with links into examples/web/', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  assert.match(html, /<head>\n {2}<base href="\.\/examples\/web\/">/);
  assert.match(html, /href="game\/\?lang=en"/);
});

test('the Japanese and Chinese choosers pass their language to the tutorial and the guide', () => {
  for (const lang of ['ja', 'zh-CN']) {
    const html = fs.readFileSync(path.join(site, `examples/web/demos.${lang}.html`), 'utf8');
    for (const page of ['tutorial/', 'p2p-multiplayer.html']) {
      const links = Array.from(html.matchAll(/href="([^"]+)"/g), ([, href]) => href)
        .filter(href => href.split(/[?#]/)[0] === page);
      assert.deepEqual(links, [`${page}?lang=${lang}`], `demos.${lang}.html`);
    }
  }
});

test('the site is served as-is, without Jekyll', () => {
  assert.ok(fs.existsSync(path.join(site, '.nojekyll')));
});

function htmlFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.html'))
    .map(entry => path.join(entry.parentPath ?? entry.path, entry.name));
}

test('every relative link and script on the site resolves to a published file', () => {
  const missing = [];
  for (const file of htmlFiles(site)) {
    const html = fs.readFileSync(file, 'utf8');
    const base = html.match(/<base href="([^"]+)"/)?.[1];
    const documentDir = path.dirname(file);
    const from = base ? path.resolve(documentDir, base) : documentDir;
    const refs = [
      ...Array.from(html.matchAll(/(<base )?\b(?:href|src)="([^"]+)"/g),
        ([, baseTag, ref]) => [ref, baseTag ? documentDir : from]),
      ...Array.from(html.matchAll(/\bimport\(\s*'(\.{1,2}\/[^']+)'\s*\)/g),
        ([, ref]) => [ref, from]),
    ];
    for (const [ref, relativeTo] of refs) {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref) || ref.includes('${')) continue;
      const refPath = ref.split(/[?#]/)[0];
      let target = path.resolve(relativeTo, refPath);
      if (refPath === '' || refPath.endsWith('/')) target = path.join(target, 'index.html');
      if (!target.startsWith(site) || !fs.existsSync(target)) {
        missing.push(`${path.relative(site, file)} -> ${ref}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});
