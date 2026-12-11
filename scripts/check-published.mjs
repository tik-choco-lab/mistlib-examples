// Checks that the versions the documentation names are the ones actually published on npm
// and GitHub Releases. check-skills.mjs covers consistency inside the repository; this
// script compares the repository with the public registries, so it needs the network.
// Usage: node scripts/check-published.mjs   (exits 1 and lists every problem)
// Set GITHUB_TOKEN to avoid the GitHub API's anonymous rate limit.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFileSync(path.join(ROOT, file), 'utf8');

const ENGINE = '@tik-choco/mistlib';
const ENGINE_REPO = 'tik-choco-lab/mistlib';
const EXAMPLES_REPO = 'tik-choco-lab/mistlib-examples';
const VERSION = String.raw`\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]*[0-9A-Za-z])?`;

/** Rows of the "Which versions work together" table as arrays of cells. */
export function compatibilityRows(markdown) {
    const section = markdown.split(/^## /m).find(s => s.startsWith('Which versions work together'));
    if (!section) return [];
    return section.split(/\r?\n/).filter(line => line.startsWith('|') && !/^\|\s*-/.test(line))
        .slice(1).map(line => line.replace(/^\||\|$/g, '').split('|').map(cell => cell.trim()));
}

/**
 * What the table says about one npm package: `version` (`tag` tag) claims and the
 * "requires engine X" claims, keyed by package name.
 */
export function npmClaims(rows) {
    const claims = [];
    for (const [first, ...cells] of rows) {
        const pkg = first.match(/`(@[a-z0-9-]+\/[a-z0-9-]+)`/)?.[1];
        if (!pkg || !/npm/i.test(first)) continue;
        for (const cell of cells) {
            for (const [, version, tag] of cell.matchAll(new RegExp(`\`(${VERSION})\` \\(\`([a-z0-9-]+)\` tag\\)`, 'g'))) {
                const requires = cell.match(new RegExp(`requires engine (${VERSION})`))?.[1];
                claims.push({ pkg, version, tag, requires });
            }
        }
    }
    return claims;
}

/** Release tags (`vX.Y.Z`) named in the native engine row. */
export function releaseClaims(rows) {
    const row = rows.find(([first]) => /native engine/i.test(first));
    if (!row) return [];
    return [...new Set(row.slice(1).flatMap(cell => [...cell.matchAll(new RegExp(`\`v(${VERSION})\``, 'g'))].map(m => m[1])))];
}

/** Package/version pairs from `npm i` commands that pin versions. */
export function pinnedInstalls(text) {
    const pairs = [];
    for (const [command] of text.matchAll(/npm i(?:nstall)? (?:@[a-z0-9-]+\/[a-z0-9-]+@\S+ ?)+/g)) {
        for (const [, pkg, version] of command.matchAll(new RegExp(`(@[a-z0-9-]+\\/[a-z0-9-]+)@(${VERSION})`, 'g'))) {
            pairs.push({ pkg, version });
        }
    }
    return pairs;
}

/**
 * Installs of the Web wrapper packed from a clone of this repository: the commit the guide
 * checks out (`git -C mistlib-examples checkout <ref>`) and the engine and tarball versions
 * of `npm i <engine>@X ./tik-choco-mistlib-web-Y.tgz`.
 */
export function sourceInstalls(text) {
    const refs = [...new Set([...text.matchAll(/git -C mistlib-examples checkout ([0-9A-Za-z._\/-]+)/g)].map(m => m[1]))];
    const tarballs = [...text.matchAll(new RegExp(`npm i (@[a-z0-9-]+\\/[a-z0-9-]+)@(${VERSION}) \\.\\/tik-choco-mistlib-web-(${VERSION})\\.tgz`, 'g'))]
        .map(([, engine, engineVersion, version]) => ({ engine, engineVersion, version }));
    return { refs, tarballs };
}

/** "`npm i <pkg>` without a version installs `X`" sentences. */
export function unpinnedClaims(text) {
    return [...text.matchAll(new RegExp(`\`npm i (@[a-z0-9-]+\\/[a-z0-9-]+)\`\\s+without a version\\s+installs \`(${VERSION})\``, 'g'))]
        .map(([, pkg, version]) => ({ pkg, version }));
}

/**
 * Compares the claims with registry data. `registry` maps package name to the npm
 * packument ({ 'dist-tags', versions }) or null when it could not be fetched; `releases`
 * maps engine version to { assets } or null when the release does not exist.
 */
export function compare({ enginePackage = ENGINE, claims, releases: releaseVersions, installs, unpinned, engine, wrapper, sources = [] }, registry, releases, sourcePackages = {}) {
    const problems = [];
    const notes = [];
    const published = (pkg, version) => Boolean(registry[pkg]?.versions?.[version]);
    const missingPkg = pkg => { if (!registry[pkg]) { problems.push(`npm: could not read ${pkg}`); return true; } return false; };

    for (const { pkg, version, tag, requires } of claims) {
        if (missingPkg(pkg)) continue;
        const actual = registry[pkg]['dist-tags']?.[tag];
        if (actual !== version) problems.push(`COMPATIBILITY.md: ${pkg} \`${tag}\` is ${actual ?? 'not set'} on npm, the table says ${version}`);
        if (!published(pkg, version)) { problems.push(`COMPATIBILITY.md: ${pkg}@${version} is not on npm`); continue; }
        const peer = registry[pkg].versions[version].peerDependencies?.[enginePackage] ?? registry[pkg].versions[version].dependencies?.[enginePackage];
        if (requires && peer !== requires) problems.push(`COMPATIBILITY.md: ${pkg}@${version} requires ${enginePackage}@${peer ?? 'nothing'} on npm, the table says engine ${requires}`);
    }
    for (const { file, pkg, version } of installs) {
        if (missingPkg(pkg)) continue;
        if (!published(pkg, version)) problems.push(`${file}: installs ${pkg}@${version}, which is not on npm`);
    }
    for (const { file, pkg, version } of unpinned) {
        if (missingPkg(pkg)) continue;
        const latest = registry[pkg]['dist-tags']?.latest;
        if (latest !== version) problems.push(`${file}: says \`npm i ${pkg}\` installs ${version}, npm latest is ${latest}`);
    }

    const pins = Object.entries(engine).filter(([, v]) => v);
    if (new Set(pins.map(([, v]) => v)).size > 1) {
        problems.push(`engine pins disagree: ${pins.map(([where, v]) => `${where}=${v}`).join(', ')}`);
    }
    const engineVersion = engine['scripts/engine-api.json'];
    if (engineVersion && !missingPkg(enginePackage) && !published(enginePackage, engineVersion)) {
        problems.push(`scripts/engine-api.json: ${enginePackage}@${engineVersion} is not on npm`);
    }
    for (const version of new Set([engineVersion, ...releaseVersions].filter(Boolean))) {
        const release = releases[version];
        if (release === undefined) problems.push(`GitHub: could not read release v${version} of ${ENGINE_REPO}`);
        else if (release === null) problems.push(`GitHub: ${ENGINE_REPO} has no release v${version}`);
        else if (!release.assets?.length) problems.push(`GitHub: release v${version} of ${ENGINE_REPO} has no assets`);
    }

    const sourceRefs = new Set(sources.flatMap(s => s.refs));
    if (sourceRefs.size > 1) problems.push(`guides check out different commits of mistlib-examples: ${[...sourceRefs].join(', ')}`);
    for (const { file, refs, tarballs } of sources) {
        if (tarballs.length && !refs.length) problems.push(`${file}: installs a packed Web wrapper without naming the mistlib-examples commit to check out`);
        for (const ref of refs) {
            const pkg = sourcePackages[ref];
            if (pkg === undefined) { problems.push(`GitHub: could not read wrappers/web/package.json at mistlib-examples ${ref}`); continue; }
            if (pkg === null) { problems.push(`${file}: mistlib-examples has no wrappers/web/package.json at ${ref}`); continue; }
            for (const t of tarballs) {
                if (pkg.version !== t.version) problems.push(`${file}: mistlib-examples ${ref} packs ${pkg.name}@${pkg.version}, the guide installs tik-choco-mistlib-web-${t.version}.tgz`);
                const peer = pkg.peerDependencies?.[t.engine];
                if (peer !== t.engineVersion) problems.push(`${file}: the wrapper at mistlib-examples ${ref} requires ${t.engine}@${peer ?? 'nothing'}, the guide installs ${t.engineVersion}`);
            }
        }
    }

    if (wrapper && registry[wrapper.name] && !published(wrapper.name, wrapper.version)) {
        if (installs.some(i => i.pkg === wrapper.name && i.version === wrapper.version)) {
            problems.push(`wrappers/web/package.json: ${wrapper.name}@${wrapper.version} is installed by the docs but not on npm`);
        } else {
            notes.push(`${wrapper.name}@${wrapper.version} (wrappers/web/package.json) is not published yet`);
        }
    }
    return { problems, notes };
}

function markdownFiles(dir) {
    const full = path.join(ROOT, dir);
    if (!existsSync(full)) return [];
    return readdirSync(full, { withFileTypes: true }).flatMap(entry => {
        const rel = path.posix.join(dir, entry.name);
        if (entry.isDirectory()) return markdownFiles(rel);
        return entry.name.endsWith('.md') ? [rel] : [];
    });
}

/** Everything the documentation and manifests claim, read from the working tree. */
export function collect() {
    const rows = compatibilityRows(read('COMPATIBILITY.md'));
    const docs = ['COMPATIBILITY.md', 'llms.txt', ...readdirSync(ROOT).filter(f => /^README.*\.md$/.test(f)),
        ...readdirSync(path.join(ROOT, 'wrappers/web')).filter(f => f.endsWith('.md')).map(f => `wrappers/web/${f}`),
        ...markdownFiles('skills'), 'examples/web/p2p-multiplayer.html'];
    const wrapper = JSON.parse(read('wrappers/web/package.json'));
    return {
        enginePackage: ENGINE,
        claims: npmClaims(rows),
        releases: releaseClaims(rows),
        installs: docs.flatMap(file => pinnedInstalls(read(file)).map(pair => ({ file, ...pair }))),
        unpinned: docs.flatMap(file => unpinnedClaims(read(file)).map(pair => ({ file, ...pair }))),
        sources: docs.map(file => ({ file, ...sourceInstalls(read(file)) })).filter(s => s.refs.length || s.tarballs.length),
        engine: {
            'scripts/engine-api.json': JSON.parse(read('scripts/engine-api.json')).engineVersion,
            'Justfile fetch': read('Justfile').match(/^fetch version="([^"]+)"/m)?.[1],
            'wrappers/web/package.json peerDependencies': wrapper.peerDependencies?.[ENGINE],
        },
        wrapper: { name: wrapper.name, version: wrapper.version },
    };
}

async function fetchJson(url, headers = {}) {
    const response = await fetch(url, { headers: { accept: 'application/json', ...headers } });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    return response.json();
}

export async function check() {
    const facts = collect();
    const errors = [];
    const packages = [...new Set([ENGINE, ...facts.claims.map(c => c.pkg), ...facts.installs.map(i => i.pkg),
        ...facts.unpinned.map(u => u.pkg), facts.wrapper.name])];
    const registry = {};
    await Promise.all(packages.map(async pkg => {
        try { registry[pkg] = await fetchJson(`https://registry.npmjs.org/${pkg.replace('/', '%2F')}`); }
        catch (error) { errors.push(`npm: ${error.message}`); }
    }));
    const headers = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
    const releases = {};
    const versions = new Set([facts.engine['scripts/engine-api.json'], ...facts.releases].filter(Boolean));
    await Promise.all([...versions].map(async version => {
        try { releases[version] = await fetchJson(`https://api.github.com/repos/${ENGINE_REPO}/releases/tags/v${version}`, headers); }
        catch (error) { errors.push(`GitHub: ${error.message}`); }
    }));
    const sourcePackages = {};
    await Promise.all([...new Set(facts.sources.flatMap(s => s.refs))].map(async ref => {
        try { sourcePackages[ref] = await fetchJson(`https://api.github.com/repos/${EXAMPLES_REPO}/contents/wrappers/web/package.json?ref=${encodeURIComponent(ref)}`, { ...headers, accept: 'application/vnd.github.raw+json' }); }
        catch (error) { errors.push(`GitHub: ${error.message}`); }
    }));
    const { problems, notes } = compare(facts, registry, releases, sourcePackages);
    return { problems: [...errors, ...problems], notes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const { problems, notes } = await check();
    for (const note of notes) console.log(`note: ${note}`);
    for (const problem of problems) console.error(problem);
    if (problems.length) process.exit(1);
    console.log('published: OK');
}
