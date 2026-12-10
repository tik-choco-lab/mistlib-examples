import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildConfig, createProject, extractReadme, manifest, readReadme } from './lib.mjs';

const sample = [
    '   ```json', '   {"signaling":{"nostr":{"relays":[],"inviteSalt":"mistlib-text-tutorial","inviteCode":"PASTE"}}}', '   ```',
    '   ```csharp', '   public class TutorialChat', '   {', '       int x;', '   }', '   ```',
].join('\n');

test('README blocks are extracted without the list indentation', () => {
    const { script, configJson } = extractReadme(sample);
    assert.equal(script, 'public class TutorialChat\n{\n    int x;\n}\n');
    assert.equal(JSON.parse(configJson).signaling.nostr.inviteCode, 'PASTE');
});

test('missing or duplicated blocks fail', () => {
    assert.throws(() => extractReadme('# nothing'), /found 0/);
    assert.throws(() => extractReadme(`${sample}\n${sample}`), /found 2/);
});

test('this README still has both blocks', () => {
    const { script, configJson } = readReadme();
    assert.match(script, /class TutorialChat : MonoBehaviour/);
    assert.equal(JSON.parse(configJson).signaling.nostr.inviteSalt, 'mistlib-text-tutorial');
});

test('local config uses only the loopback relay and no ICE servers', () => {
    const { configJson } = readReadme();
    const local = buildConfig(configJson, { inviteCode: 'c', relayUrl: 'ws://127.0.0.1:1234' });
    assert.deepEqual(local.signaling.nostr.relays, ['ws://127.0.0.1:1234']);
    assert.deepEqual(local.iceServers, []);
    assert.equal(local.signalingUrl, 'ws://127.0.0.1:1234');
    const shared = buildConfig(configJson, { inviteCode: 'c' });
    assert.deepEqual(shared.signaling.nostr.relays, []);
    assert.equal(shared.signaling.nostr.inviteCode, 'c');
    assert.equal('iceServers' in shared, false);
});

test('manifest references the wrapper by absolute path', () => {
    const { dependencies } = manifest('/repo/wrappers/unity/MistLib');
    const expected = path.resolve('/repo/wrappers/unity/MistLib').split(path.sep).join('/');
    assert.equal(dependencies['com.tik-choco.mistlib'], `file:${expected}`);
    assert.match(dependencies['com.unity.test-framework'], /^1\.4\./);
});

test('project creation fills an empty directory and refuses a non-empty one', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'mistlib-unity-project-'));
    try {
        createProject(dir);
        const script = readFileSync(path.join(dir, 'Assets/MistLibCheck/Runtime/TutorialChat.cs'), 'utf8');
        assert.equal(script, readReadme().script);
        assert.ok(existsSync(path.join(dir, 'Assets/MistLibCheck/Tests/UnityChecks.cs')));
        const file = path.join(dir, 'Packages/manifest.json');
        assert.ok(existsSync(file));
        writeFileSync(file, 'keep');
        assert.throws(() => createProject(dir), /non-empty/);
        assert.equal(readFileSync(file, 'utf8'), 'keep');
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
