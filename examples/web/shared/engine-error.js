let alert;

export function renderDemoError(element, ...content) {
    element.classList.add('demo-error');
    element.replaceChildren(...content);
}

export function showDemoError(...content) {
    const overlay = document.createElement('section');
    overlay.lang = 'en';
    overlay.setAttribute('role', 'alert');
    document.body.append(overlay);
    renderDemoError(overlay, ...content);
    return overlay;
}

export function requireSecureContext() {
    if (window.isSecureContext) return true;

    const summary = document.createElement('strong');
    summary.textContent = 'These demos require a secure context.';
    const detail = document.createElement('div');
    detail.textContent = 'Plain HTTP at a LAN address does not provide one.';
    const hint = document.createElement('div');
    hint.textContent = 'Serve and open the demo from localhost on each device, or open a second localhost window on the same device. You can also use HTTPS.';
    showDemoError(summary, detail, hint);
    return false;
}

export function retryButton(onRetry) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Retry';
    button.addEventListener('click', onRetry);
    return button;
}

// Pass onRetry to add a Retry button to the error panel.
export async function withEngineError(start, onRetry) {
    try {
        const result = await start();
        alert?.remove();
        alert = undefined;
        return result;
    } catch (error) {
        showEngineError(error, onRetry);
        throw error;
    }
}

function showEngineError(error, onRetry) {
    alert?.remove();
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

    const content = [summary, detail, version, networkHint, localHint];
    if (onRetry) content.push(retryButton(onRetry));
    alert = showDemoError(...content);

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
