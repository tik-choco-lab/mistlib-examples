let alert;

export async function withEngineError(start) {
    try {
        const result = await start();
        alert?.remove();
        alert = undefined;
        return result;
    } catch (error) {
        showEngineError(error);
        throw error;
    }
}

function showEngineError(error) {
    alert?.remove();
    const overlay = document.createElement('section');
    overlay.lang = 'en';
    overlay.setAttribute('role', 'alert');
    overlay.style.cssText = `
        position: fixed; bottom: 1rem; left: 1rem; right: 1rem;
        z-index: 2147483647; max-width: 40rem; max-height: 50vh; overflow: auto;
        margin-inline: auto; padding: 1rem; border: 2px solid #9d2222;
        background: #fff; color: #161616; font: 1rem/1.5 system-ui;
        overflow-wrap: anywhere;
    `;

    const summary = document.createElement('strong');
    summary.textContent = 'The networking engine failed to load.';
    const detail = document.createElement('div');
    detail.textContent = error?.message ?? String(error);
    const version = document.createElement('div');
    version.textContent = 'Expected engine version: unavailable';
    const networkHint = document.createElement('div');
    networkHint.textContent = 'Check your network connection or the CDN.';
    const localHint = document.createElement('div');
    const localPath = '../../mistlib-wasm/pkg/mistlib_wasm.js';
    localHint.textContent = `For a local build, run just fetch, then point the import map at ${localPath}.`;

    document.body.append(overlay);
    overlay.append(summary, detail, version, networkHint, localHint);
    alert = overlay;

    // The wrapper's peer dependency stays available even if the import map is broken.
    fetch(new URL('../../../wrappers/web/package.json', import.meta.url))
        .then(response => response.ok ? response.json() : null)
        .then(manifest => {
            const pin = manifest?.peerDependencies?.['@tik-choco/mistlib'];
            if (pin) {
                version.textContent = `Expected engine version: ${pin}`;
                localHint.textContent = `For a local build, run just fetch ${pin}, then point the import map at ${localPath}.`;
            }
        })
        .catch(() => {});
}
