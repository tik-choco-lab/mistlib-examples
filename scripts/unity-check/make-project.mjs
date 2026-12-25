// Creates a clean Unity 6 project for the MistLib checks: node make-project.mjs <dir>
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT, createProject } from './lib.mjs';

const [dir, ...rest] = process.argv.slice(2);
try {
    if (!dir || rest.length) throw new Error('usage: node scripts/unity-check/make-project.mjs <dir>');
    console.log(`Created ${createProject(dir)}`);
    const plugins = path.join(ROOT, 'wrappers/unity/MistLib/Runtime/Plugins');
    if (!['libmistlib.so', 'libmistlib.dylib', 'mistlib.dll'].some(name => existsSync(path.join(plugins, name)))) {
        console.warn('Warning: no native plugin found. Run `just fetch 0.8.0-beta.10` before opening the project.');
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
