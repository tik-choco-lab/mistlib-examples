// Checks that the agent skills in skills/ agree with the guides and code they describe.
// Usage: node scripts/check-skills.mjs   (exits 1 and lists every problem)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFileSync(path.join(ROOT, file), 'utf8');

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const READMES = ['README.md', 'README.ja.md', 'README.zh-CN.md'];

/** `name` and `description` from a SKILL.md frontmatter block, or null. */
export function frontmatter(text) {
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    if (!match) return null;
    const fields = {};
    for (const line of match[1].split(/\r?\n/)) {
        const field = line.match(/^([a-z-]+):\s*(.*)$/);
        if (field) fields[field[1]] = field[2].trim();
    }
    return fields;
}

/** GitHub's anchor for a Markdown heading. */
export function slug(heading) {
    return heading.trim().toLowerCase().replace(/[`*_]/g, '')
        .replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
}

export function anchors(markdown) {
    const seen = new Map();
    const result = new Set();
    for (const [, heading] of markdown.replace(/```[\s\S]*?```/g, '').matchAll(/^#{1,6}\s+(.+)$/gm)) {
        const base = slug(heading);
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        result.add(count ? `${base}-${count}` : base);
    }
    return result;
}

/** Relative link targets in Markdown, without external URLs. */
export function relativeLinks(markdown) {
    return [...markdown.matchAll(/\]\(([^)\s]+)\)/g)].map(m => m[1])
        .filter(link => !/^[a-z]+:/i.test(link));
}

/** Fenced code blocks of one language, with the fence indentation removed. */
export function codeBlocks(markdown, language) {
    const fence = new RegExp(`^([ \\t]*)\`\`\`${language}[ \\t]*\\r?\\n([\\s\\S]*?)\\r?\\n[ \\t]*\`\`\``, 'gm');
    return [...markdown.matchAll(fence)].map(([, indent, body]) => body.split(/\r?\n/)
        .map(line => (line.startsWith(indent) ? line.slice(indent.length) : line)).join('\n'));
}

export const versions = text => new Set(text.match(/\b\d+\.\d+\.\d+(?:-beta\.\d+)?\b/g) ?? []);

const tutorialConfig = markdown => codeBlocks(markdown, 'json').filter(b => b.includes('mistlib-text-tutorial'));
const npmInstall = text => text.match(/npm i @tik-choco\/mistlib@\S+ @tik-choco\/mistlib-web@[^\s`]+/g) ?? [];

/** Each README must carry the same single TutorialChat script. `docs` maps file name to text. */
export function tutorialChatProblems(docs) {
    const problems = [];
    let first;
    for (const [file, text] of Object.entries(docs)) {
        const blocks = codeBlocks(text, 'csharp').filter(b => b.includes('class TutorialChat'));
        if (blocks.length !== 1) { problems.push(`${file}: expected one csharp TutorialChat block`); continue; }
        first ??= { file, block: blocks[0] };
        if (blocks[0] !== first.block) problems.push(`${file}: TutorialChat differs from ${first.file}`);
    }
    return problems;
}

// Strings the Unity steps promise; each must exist in the code that produces it.
const UNITY_OUTPUT = [
    ['initialized; joining room: ', 'wrappers/unity/MistLib/Runtime/Core/MistEngine.cs'],
    ['Joined room: ', 'wrappers/unity/MistLib/Runtime/Core/MistEngine.cs'],
    ['Room join failed', 'wrappers/unity/MistLib/Runtime/Core/MistEngine.cs'],
    ['the engine rejected the signaling configuration', 'wrappers/unity/MistLib/Runtime/Core/MistEngine.cs'],
    ['MistLib was not initialized', 'wrappers/unity/MistLib/Runtime/Core/MistEngine.cs'],
    ['Connected to ', 'README.md'],
    ['Received: ', 'README.md'],
    ['Unity got: ', 'README.md'],
    ["'Connected! ", 'examples/web/tutorial/index.html'],
    ["'Round trip complete! ", 'examples/web/tutorial/index.html'],
    ["'PEER_CONNECTED\\n'", 'examples/web/tutorial/index.html'],
    ["'PEER_DISCONNECTED\\n'", 'examples/web/tutorial/index.html'],
    ["'RAW '", 'examples/web/tutorial/index.html'],
];

export function check() {
    const problems = [];
    const compatibility = read('COMPATIBILITY.md');
    const known = versions(compatibility);
    const engine = read('Justfile').match(/^fetch version="([^"]+)"/m)?.[1];
    if (!engine) problems.push('Justfile: no default version in the fetch recipe');

    const skills = existsSync(path.join(ROOT, 'skills'))
        ? readdirSync(path.join(ROOT, 'skills'), { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name)
        : [];
    if (!skills.length) problems.push('skills/: no skill directories');

    for (const skill of skills) {
        const dir = `skills/${skill}`;
        const main = `${dir}/SKILL.md`;
        if (!existsSync(path.join(ROOT, main))) { problems.push(`${main}: missing`); continue; }
        const fields = frontmatter(read(main));
        if (!fields) problems.push(`${main}: no frontmatter`);
        else {
            if (fields.name !== skill || !NAME.test(fields.name ?? '') || fields.name.length > 64) {
                problems.push(`${main}: name must be "${skill}" (lowercase letters, digits, hyphens, at most 64)`);
            }
            if (!fields.description || fields.description.length > 1024) {
                problems.push(`${main}: description must be 1–1024 characters`);
            }
        }
        const files = [main, ...(existsSync(path.join(ROOT, dir, 'references'))
            ? readdirSync(path.join(ROOT, dir, 'references')).filter(f => f.endsWith('.md')).map(f => `${dir}/references/${f}`)
            : [])];
        for (const file of files) {
            const text = read(file);
            for (const link of relativeLinks(text)) {
                const [target, anchor] = link.split('#');
                const resolved = target ? path.join(path.dirname(file), target) : file;
                if (!existsSync(path.join(ROOT, resolved))) { problems.push(`${file}: broken link ${link}`); continue; }
                if (anchor && resolved.endsWith('.md') && !anchors(read(resolved)).has(anchor)) {
                    problems.push(`${file}: no heading #${anchor} in ${resolved}`);
                }
            }
            for (const version of versions(text)) {
                if (!known.has(version)) problems.push(`${file}: version ${version} is not in COMPATIBILITY.md`);
            }
            if (engine && /engine 0\.8\.\d/.test(text) && !text.includes(engine)) {
                problems.push(`${file}: does not name the engine version ${engine} from the Justfile`);
            }
            for (const block of tutorialConfig(text)) {
                for (const readme of READMES) {
                    if (!tutorialConfig(read(readme)).includes(block)) problems.push(`${file}: Unity Config Json differs from ${readme}`);
                }
            }
            for (const command of npmInstall(text)) {
                for (const other of ['COMPATIBILITY.md', 'wrappers/web/README.md']) {
                    if (!npmInstall(read(other)).includes(command)) problems.push(`${file}: "${command}" is not in ${other}`);
                }
            }
        }
    }

    for (const readme of READMES) {
        if (tutorialConfig(read(readme)).length !== 1) problems.push(`${readme}: expected one Unity Config Json block`);
    }
    problems.push(...tutorialChatProblems(Object.fromEntries(READMES.map(f => [f, read(f)]))));
    for (const [text, file] of UNITY_OUTPUT) {
        if (!read(file).includes(text)) problems.push(`${file}: no longer contains ${JSON.stringify(text)}, which the Unity steps quote`);
    }
    const unityPackage = JSON.parse(read('wrappers/unity/MistLib/package.json'));
    if (engine && !unityPackage.description.includes(engine)) {
        problems.push(`wrappers/unity/MistLib/package.json: description does not name engine ${engine}`);
    }
    return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const problems = check();
    for (const problem of problems) console.error(problem);
    if (problems.length) process.exit(1);
    console.log('skills: OK');
}
