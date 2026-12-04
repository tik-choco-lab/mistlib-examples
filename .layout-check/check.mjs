// Scratch layout check for the optimization demo (untracked; deleted after the run).
// Serves a worktree on 127.0.0.1 and drives headless Firefox over WebDriver BiDi.
// Firefox's HTTP/HTTPS proxy points at a closed local port, so the CDN imports
// (three.js, mistlib) fail instead of reaching the internet.
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';

const [, , ROOT, OUT, OVERRIDE_PAGE] = process.argv;
const FIREFOX = '/usr/bin/firefox';
const PAGE = '/examples/web/optimization_demo.html';
const VIEWPORTS = [
  { name: 'phone-360x740', width: 360, height: 740 },
  { name: 'phone-390x844', width: 390, height: 844 },
  { name: 'phone-landscape-740x360', width: 740, height: 360 },
  { name: 'desktop-1280x800', width: 1280, height: 800 },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};

function startStaticServer(root, overridePage) {
  const server = http.createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url, 'http://127.0.0.1');
      const decoded = decodeURIComponent(pathname);
      if (overridePage && decoded === PAGE) {
        res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store' });
        res.end(await fs.readFile(overridePage));
        return;
      }
      const file = path.join(root, decoded.endsWith('/') ? `${decoded}index.html` : decoded);
      if (!file.startsWith(root + path.sep)) {
        res.writeHead(403).end();
        return;
      }
      const body = await fs.readFile(file);
      res.writeHead(200, {
        'content-type': MIME[path.extname(file)] ?? 'application/octet-stream',
        'cache-control': 'no-store',
      });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function userJs(proxyPort) {
  const prefs = {
    'network.proxy.type': 1,
    'network.proxy.http': '127.0.0.1',
    'network.proxy.http_port': proxyPort,
    'network.proxy.ssl': '127.0.0.1',
    'network.proxy.ssl_port': proxyPort,
    'network.proxy.no_proxies_on': 'localhost, 127.0.0.1',
    'network.captive-portal-service.enabled': false,
    'network.connectivity-service.enabled': false,
    'app.update.enabled': false,
    'extensions.update.enabled': false,
    'browser.safebrowsing.malware.enabled': false,
    'browser.safebrowsing.phishing.enabled': false,
    'datareporting.healthreport.uploadEnabled': false,
    'datareporting.policy.dataSubmissionEnabled': false,
    'toolkit.telemetry.enabled': false,
    'browser.shell.checkDefaultBrowser': false,
    'browser.aboutwelcome.enabled': false,
  };
  return Object.entries(prefs)
    .map(([key, value]) => `user_pref(${JSON.stringify(key)}, ${JSON.stringify(value)});`)
    .join('\n') + '\n';
}

async function connect(url, timeoutMs = 45000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      return await new Promise((resolve, reject) => {
        const ws = new WebSocket(url);
        ws.addEventListener('open', () => resolve(ws), { once: true });
        ws.addEventListener('error', () => reject(new Error('websocket connect failed')), { once: true });
      });
    } catch (err) {
      if (Date.now() > deadline) throw err;
      await new Promise((r) => setTimeout(r, 250));
    }
  }
}

class Bidi {
  #nextId = 1;
  #pending = new Map();
  constructor(ws) {
    this.ws = ws;
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'event' || msg.id === undefined) return;
      const waiter = this.#pending.get(msg.id);
      if (!waiter) return;
      this.#pending.delete(msg.id);
      if (msg.type === 'error') waiter.reject(new Error(`${msg.error}: ${msg.message}`));
      else waiter.resolve(msg.result);
    });
  }
  send(method, params = {}) {
    const id = this.#nextId++;
    return new Promise((resolve, reject) => {
      this.#pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

// Runs in the page. Returns a JSON string of layout facts.
async function measure(scenario) {
  await new Promise((r) => setTimeout(r, scenario === 'as-shipped' ? 1500 : 50));
  const overlay = document.querySelector('.demo-error');
  if (scenario === 'overlay-hidden' && overlay) overlay.style.display = 'none';
  await new Promise((r) => setTimeout(r, 50));

  const name = (el) => (el ? `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}` : null);
  const rect = (el) => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) };
  };
  const de = document.documentElement;
  const btn = document.getElementById('spawn-bot');
  const cc = document.getElementById('canvas-container');
  const panel = document.querySelector('.ui-panel');
  const out = {
    viewport: `${innerWidth}x${innerHeight}`,
    bodyFlexDirection: getComputedStyle(document.body).flexDirection,
    clientWidth: de.clientWidth,
    scrollWidth: de.scrollWidth,
    scrollHeight: de.scrollHeight,
    engineErrorOverlayPresent: !!overlay,
    engineErrorOverlayVisible: !!overlay && overlay.style.display !== 'none',
    panel: rect(panel),
    canvasContainer: rect(cc),
  };

  // Sideways scroll: scroll as far right as possible and see whether the page moved.
  window.scrollTo(0, 0);
  window.scrollTo(100000, 0);
  out.maxScrollX = Math.round(window.scrollX);
  window.scrollTo(0, 0);

  // Elements whose box extends past the left or right edge of the viewport.
  out.elementsPastViewportEdge = [...document.body.querySelectorAll('*')]
    .filter((el) => {
      const b = el.getBoundingClientRect();
      return (b.width || b.height) && (b.right > innerWidth + 0.5 || b.left < -0.5);
    })
    .slice(0, 8)
    .map((el) => `${name(el)}.${String(el.className).split(' ')[0] || '-'}`);

  // Spawn button: bring it into view, then check that it is the topmost element at its centre.
  btn.scrollIntoView({ block: 'center' });
  const bb = btn.getBoundingClientRect();
  const hitBtn = document.elementFromPoint(bb.left + bb.width / 2, bb.top + bb.height / 2);
  out.spawnButton = {
    ...rect(btn),
    fitsViewportWidth: bb.left >= 0 && bb.right <= innerWidth,
    reachable: !!hitBtn && btn.contains(hitBtn),
    topmostAtCentre: name(hitBtn),
  };

  // Visualization: bring its container into view, then check what is topmost at the centre of the visible part.
  cc.scrollIntoView({ block: 'center' });
  const cb = cc.getBoundingClientRect();
  const visTop = Math.max(0, cb.top);
  const visBottom = Math.min(innerHeight, cb.bottom);
  const hitCanvas = document.elementFromPoint(innerWidth / 2, (visTop + visBottom) / 2);
  out.canvasVisibleHeight = Math.round(visBottom - visTop);
  out.canvasTopmostAtCentre = name(hitCanvas);
  out.canvasCentreCoveredByPanel = !!hitCanvas && !!panel && panel.contains(hitCanvas);
  window.scrollTo(0, 0);
  return JSON.stringify(out);
}

async function evaluate(bidi, context, fn, ...args) {
  const expression = `(${fn.toString()})(${args.map((a) => JSON.stringify(a)).join(', ')})`;
  const res = await bidi.send('script.evaluate', {
    expression,
    target: { context },
    awaitPromise: true,
    resultOwnership: 'none',
  });
  if (res.exceptionDetails) throw new Error(`evaluate failed: ${res.exceptionDetails.text}`);
  return res.result.value;
}

async function shot(bidi, context, file) {
  const { data } = await bidi.send('browsingContext.captureScreenshot', {
    context,
    format: { type: 'image/png' },
  });
  await fs.writeFile(file, Buffer.from(data, 'base64'));
}

const server = await startStaticServer(ROOT, OVERRIDE_PAGE);
const staticPort = server.address().port;
const proxyPort = await freePort();
const debugPort = await freePort();
const profile = path.join(OUT, 'profile');
await fs.mkdir(profile, { recursive: true });
await fs.writeFile(path.join(profile, 'user.js'), userJs(proxyPort));
await fs.mkdir(OUT, { recursive: true });

const firefox = spawn(FIREFOX, [
  '--headless', '--no-remote', '--profile', profile,
  '--remote-debugging-port', String(debugPort), 'about:blank',
], { stdio: 'ignore', env: { ...process.env, MOZ_HEADLESS: '1' } });

const report = {};
try {
  const bidi = new Bidi(await connect(`ws://127.0.0.1:${debugPort}/session`));
  await bidi.send('session.new', { capabilities: {} });
  const { contexts } = await bidi.send('browsingContext.getTree', {});
  const context = contexts[0].context;
  const url = `http://127.0.0.1:${staticPort}${PAGE}`;

  for (const vp of VIEWPORTS) {
    await bidi.send('browsingContext.setViewport', {
      context,
      viewport: { width: vp.width, height: vp.height },
      devicePixelRatio: 1,
    });
    await bidi.send('browsingContext.navigate', { context, url, wait: 'complete' });
    const asShipped = JSON.parse(await evaluate(bidi, context, measure, 'as-shipped'));
    await shot(bidi, context, path.join(OUT, `${vp.name}-as-shipped.png`));
    const overlayHidden = JSON.parse(await evaluate(bidi, context, measure, 'overlay-hidden'));
    await shot(bidi, context, path.join(OUT, `${vp.name}-overlay-hidden.png`));
    report[vp.name] = { asShipped, overlayHidden };
  }
  console.log(JSON.stringify(report, null, 2));
} finally {
  firefox.kill('SIGTERM');
  server.close();
}
