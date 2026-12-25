import assert from 'node:assert/strict';
import test from 'node:test';
import { collect, compare, compatibilityRows, npmClaims, pinnedInstalls, releaseClaims, sourceInstalls, unpinnedClaims } from './check-published.mjs';

const TABLE = `# Compatibility

## Which versions work together

| Package | New line | Old line |
| --- | --- | --- |
| \`@x/engine\` (npm, engine WASM) | \`1.1.0-beta.2\` (\`beta\` tag) | \`1.0.0\` (\`latest\` tag) |
| \`@x/web\` (npm, Web wrapper) | \`0.2.0-beta.1\` (\`beta\` tag), which requires engine 1.1.0-beta.2 | \`0.1.0\` (\`latest\` tag), which requires engine 1.0.0 |
| Native engine ([releases](https://example.invalid/)) | \`v1.1.0-beta.2\` (\`just fetch 1.1.0-beta.2\`) | \`v1.0.0\` |
| Unity wrapper (\`wrappers/unity\`) | Engine 1.1.0-beta.2 | — |

## Next
| a | b |
`;

test('npmClaims reads tag and engine claims from the table', () => {
    const rows = compatibilityRows(TABLE);
    assert.equal(rows.length, 4);
    assert.deepEqual(npmClaims(rows), [
        { pkg: '@x/engine', version: '1.1.0-beta.2', tag: 'beta', requires: undefined },
        { pkg: '@x/engine', version: '1.0.0', tag: 'latest', requires: undefined },
        { pkg: '@x/web', version: '0.2.0-beta.1', tag: 'beta', requires: '1.1.0-beta.2' },
        { pkg: '@x/web', version: '0.1.0', tag: 'latest', requires: '1.0.0' },
    ]);
    assert.deepEqual(releaseClaims(rows), ['1.1.0-beta.2', '1.0.0']);
});

test('pinnedInstalls and unpinnedClaims read install commands', () => {
    assert.deepEqual(pinnedInstalls('run `npm i @x/engine@1.1.0-beta.2 @x/web@0.2.0-beta.1`, or `npm i @x/web@beta`'),
        [{ pkg: '@x/engine', version: '1.1.0-beta.2' }, { pkg: '@x/web', version: '0.2.0-beta.1' }]);
    assert.deepEqual(unpinnedClaims('`npm i @x/web` without a version installs `0.1.0` (`latest`)'), [{ pkg: '@x/web', version: '0.1.0' }]);
});

const facts = {
    enginePackage: '@x/engine',
    claims: npmClaims(compatibilityRows(TABLE)),
    releases: ['1.1.0-beta.2', '1.0.0'],
    installs: [{ file: 'README.md', pkg: '@x/web', version: '0.2.0-beta.1' }],
    unpinned: [{ file: 'README.md', pkg: '@x/web', version: '0.1.0' }],
    engine: { 'scripts/engine-api.json': '1.1.0-beta.2', 'Justfile fetch': '1.1.0-beta.2' },
    wrapper: { name: '@x/web', version: '0.2.0-beta.2' },
};
const packument = (tags, versions) => ({ 'dist-tags': tags, versions });
const registry = () => ({
    '@x/engine': packument({ latest: '1.0.0', beta: '1.1.0-beta.2' }, { '1.0.0': {}, '1.1.0-beta.2': {} }),
    '@x/web': packument({ latest: '0.1.0', beta: '0.2.0-beta.1' }, {
        '0.1.0': { peerDependencies: { '@x/engine': '1.0.0' } },
        '0.2.0-beta.1': { peerDependencies: { '@x/engine': '1.1.0-beta.2' } },
    }),
});
const releases = { '1.1.0-beta.2': { assets: [{}] }, '1.0.0': { assets: [{}] } };

test('compare passes when the registries match the docs', () => {
    const result = compare(facts, registry(), releases);
    assert.deepEqual(result.problems, []);
    assert.deepEqual(result.notes, ['@x/web@0.2.0-beta.2 (wrappers/web/package.json) is not published yet']);
});

test('compare reports moved tags, missing versions, engine mismatches and releases', () => {
    const reg = registry();
    reg['@x/web']['dist-tags'] = { latest: '0.1.1', beta: '0.2.0-beta.1' };
    reg['@x/web'].versions['0.1.1'] = {};
    reg['@x/web'].versions['0.2.0-beta.1'].peerDependencies['@x/engine'] = '1.1.0-beta.1';
    const { problems } = compare({
        ...facts,
        installs: [...facts.installs, { file: 'SKILL.md', pkg: '@x/engine', version: '9.9.9' }],
        engine: { 'scripts/engine-api.json': '1.1.0-beta.2', 'Justfile fetch': '1.1.0-beta.3' },
    }, reg, { '1.1.0-beta.2': { assets: [] }, '1.0.0': null });
    for (const expected of [
        'COMPATIBILITY.md: @x/web `latest` is 0.1.1 on npm, the table says 0.1.0',
        'COMPATIBILITY.md: @x/web@0.2.0-beta.1 requires @x/engine@1.1.0-beta.1 on npm, the table says engine 1.1.0-beta.2',
        'SKILL.md: installs @x/engine@9.9.9, which is not on npm',
        'README.md: says `npm i @x/web` installs 0.1.0, npm latest is 0.1.1',
        'engine pins disagree: scripts/engine-api.json=1.1.0-beta.2, Justfile fetch=1.1.0-beta.3',
        'GitHub: release v1.1.0-beta.2 of tik-choco-lab/mistlib has no assets',
        'GitHub: tik-choco-lab/mistlib has no release v1.0.0',
    ]) assert.ok(problems.includes(expected), `missing: ${expected}\n${problems.join('\n')}`);
});

test('compare fails when the docs install an unpublished wrapper version', () => {
    const { problems } = compare({ ...facts, installs: [{ file: 'README.md', pkg: '@x/web', version: '0.2.0-beta.2' }] }, registry(), releases);
    assert.ok(problems.includes('wrappers/web/package.json: @x/web@0.2.0-beta.2 is installed by the docs but not on npm'));
});

const GUIDE = `\`\`\`sh
git clone https://github.com/tik-choco-lab/mistlib-examples.git
git -C mistlib-examples checkout abc1234
npm pack ./mistlib-examples/wrappers/web
npm i @x/engine@1.1.0-beta.2 ./tik-choco-mistlib-web-0.2.0-beta.2.tgz
\`\`\``;

test('sourceInstalls reads the checked-out commit and the packed tarball', () => {
    assert.deepEqual(sourceInstalls(GUIDE), {
        refs: ['abc1234'],
        tarballs: [{ engine: '@x/engine', engineVersion: '1.1.0-beta.2', version: '0.2.0-beta.2' }],
    });
});

test('compare checks the packed wrapper against the commit the guide checks out', () => {
    const source = { file: 'README.md', ...sourceInstalls(GUIDE) };
    const candidate = { name: '@x/web', version: '0.2.0-beta.2', peerDependencies: { '@x/engine': '1.1.0-beta.2' } };
    assert.deepEqual(compare({ ...facts, sources: [source] }, registry(), releases, { abc1234: candidate }).problems, []);

    const stale = { name: '@x/web', version: '0.2.0-beta.1', peerDependencies: { '@x/engine': '1.1.0-beta.1' } };
    const { problems } = compare({ ...facts, sources: [source] }, registry(), releases, { abc1234: stale });
    assert.ok(problems.includes('README.md: mistlib-examples abc1234 packs @x/web@0.2.0-beta.1, the guide installs tik-choco-mistlib-web-0.2.0-beta.2.tgz'), problems.join('\n'));
    assert.ok(problems.includes('README.md: the wrapper at mistlib-examples abc1234 requires @x/engine@1.1.0-beta.1, the guide installs 1.1.0-beta.2'), problems.join('\n'));

    const noRef = { file: 'web.md', ...sourceInstalls(GUIDE.replace(/^git -C .*\n/m, '')) };
    const other = { file: 'SKILL.md', refs: ['def5678'], tarballs: [] };
    const more = compare({ ...facts, sources: [source, noRef, other] }, registry(), releases, { abc1234: candidate, def5678: candidate }).problems;
    assert.ok(more.includes('web.md: installs a packed Web wrapper without naming the mistlib-examples commit to check out'), more.join('\n'));
    assert.ok(more.includes('guides check out different commits of mistlib-examples: abc1234, def5678'), more.join('\n'));
});

test('collect finds the claims in this repository', () => {
    const repo = collect();
    assert.ok(repo.claims.some(c => c.pkg === '@tik-choco/mistlib-web' && c.tag === 'latest'));
    assert.ok(repo.installs.some(i => i.file === 'skills/mistlib-examples/SKILL.md'));
    assert.ok(repo.unpinned.length > 0);
    assert.equal(new Set(Object.values(repo.engine)).size, 1);
    for (const file of ['wrappers/web/README.md', 'COMPATIBILITY.md', 'examples/web/p2p-multiplayer.html', 'skills/mistlib-examples/references/web.md']) {
        // Either the published wrapper pinned from npm, or the candidate packed from one named commit.
        const source = repo.sources.find(s => s.file === file);
        const pinned = repo.installs.some(i => i.file === file && i.pkg === repo.wrapper.name);
        const packed = source?.refs.length === 1 && source.tarballs.length === 1;
        assert.ok(pinned ? !source : packed, `${file}: pinned=${pinned} source=${JSON.stringify(source)}`);
    }
});
