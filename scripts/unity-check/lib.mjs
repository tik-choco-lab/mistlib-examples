// Pure helpers shared by make-project.mjs and browser-peer.mjs. No npm dependencies.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '../..');
export const ROOM = 'text-chat';
export const TEST_FRAMEWORK_VERSION = '1.4.6';

/** Fenced blocks of one language, with the fence's indentation removed. */
function blocks(markdown, language) {
    const fence = new RegExp(`^([ \\t]*)\`\`\`${language}[ \\t]*\\r?\\n([\\s\\S]*?)\\r?\\n[ \\t]*\`\`\`[ \\t]*$`, 'gm');
    return [...markdown.matchAll(fence)].map(([, indent, body]) => body.split(/\r?\n/)
        .map(line => (line.startsWith(indent) ? line.slice(indent.length) : line)).join('\n'));
}

/** The TutorialChat script and Config Json from README.md's Unity section. */
export function extractReadme(markdown) {
    const one = (language, marker) => {
        const found = blocks(markdown, language).filter(block => block.includes(marker));
        if (found.length !== 1) {
            throw new Error(`README.md: expected exactly one \`\`\`${language} block containing "${marker}", found ${found.length}`);
        }
        return `${found[0]}\n`;
    };
    return { script: one('csharp', 'class TutorialChat'), configJson: one('json', 'mistlib-text-tutorial') };
}

export const readReadme = () => extractReadme(readFileSync(path.join(ROOT, 'README.md'), 'utf8'));

/**
 * README's Config Json with a real invite code. With relayUrl, signaling stays on
 * that loopback relay and ICE servers are off, as in peer-eval's configuration.
 */
export function buildConfig(configJson, { inviteCode, relayUrl = null }) {
    const config = JSON.parse(configJson);
    config.signaling.nostr.inviteCode = inviteCode;
    if (relayUrl) {
        config.signaling.nostr.relays = [relayUrl];
        config.iceServers = [];
        config.signalingUrl = relayUrl;
    }
    return config;
}

export function manifest(wrapperDir) {
    return {
        dependencies: {
            'com.tik-choco.mistlib': `file:${path.resolve(wrapperDir).split(path.sep).join('/')}`,
            'com.unity.test-framework': TEST_FRAMEWORK_VERSION,
            // The wrapper uses JsonUtility.
            'com.unity.modules.jsonserialize': '1.0.0',
        },
    };
}

export function createProject(dir) {
    const target = path.resolve(dir);
    if (existsSync(target) && readdirSync(target).length) {
        throw new Error(`refusing to write into a non-empty directory: ${target}`);
    }
    const readme = readReadme(); // fail before creating anything
    mkdirSync(path.join(target, 'Packages'), { recursive: true });
    mkdirSync(path.join(target, 'MistLibCheck'), { recursive: true });
    cpSync(path.join(HERE, 'template'), target, { recursive: true });
    const wrapper = path.join(ROOT, 'wrappers/unity/MistLib');
    writeFileSync(path.join(target, 'Packages/manifest.json'), `${JSON.stringify(manifest(wrapper), null, 2)}\n`);
    writeFileSync(path.join(target, 'Assets/MistLibCheck/Runtime/TutorialChat.cs'), readme.script);
    writeFileSync(path.join(target, 'MistLibCheck/config.readme.json'), readme.configJson);
    return target;
}
