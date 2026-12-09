/**
 * Static check that every relative `import { … }` in the extension resolves to a
 * real export.
 *
 * The unit tests only load the pure modules under Node, so a broken import in a
 * `gi://`-using UI file is invisible to them — the shell is the first thing to
 * notice, at enable time. This walks the source tree instead of executing it, so
 * it catches those mistakes before packaging.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Every `.js` file under `src/`, plus the two entry points. */
function sourceFiles() {
    const files = [join(ROOT, 'extension.js'), join(ROOT, 'prefs.js')];
    const walk = (dir) => {
        for (const name of readdirSync(dir)) {
            const path = join(dir, name);
            if (statSync(path).isDirectory()) walk(path);
            else if (name.endsWith('.js')) files.push(path);
        }
    };
    walk(join(ROOT, 'src'));
    return files;
}

/** `import { a, b as c } from './x.js'` → the local names that must exist. */
function namedImports(source) {
    const found = [];
    const pattern = /import\s*\{([^}]*)\}\s*from\s*['"](\.[^'"]+)['"]/g;
    let match;
    while ((match = pattern.exec(source)) !== null) {
        const specifiers = match[1]
            .split(',')
            .map((part) => part.trim())
            .filter((part) => part.length > 0)
            .map((part) => part.split(/\s+as\s+/)[0].trim());
        found.push({ specifiers, target: match[2] });
    }
    return found;
}

/** Names a module exports, from `export function|const|class|let` or `export { … }`. */
function exportedNames(source) {
    const names = new Set();
    const patterns = [
        /export\s+(?:async\s+)?function\s+([A-Za-z0-9_$]+)/g,
        /export\s+const\s+([A-Za-z0-9_$]+)/g,
        /export\s+let\s+([A-Za-z0-9_$]+)/g,
        /export\s+class\s+([A-Za-z0-9_$]+)/g,
    ];
    for (const pattern of patterns) {
        let match;
        while ((match = pattern.exec(source)) !== null) names.add(match[1]);
    }

    // `export { a, b as c }`, including re-exports of imported names.
    const reexport = /export\s*\{([^}]*)\}/g;
    let match;
    while ((match = reexport.exec(source)) !== null) {
        for (const part of match[1].split(',')) {
            const name = part
                .split(/\s+as\s+/)
                .pop()
                .trim();
            if (name.length > 0) names.add(name);
        }
    }
    return names;
}

test('every relative import resolves to a real export', () => {
    const failures = [];

    for (const file of sourceFiles()) {
        const source = readFileSync(file, 'utf8');
        for (const { specifiers, target } of namedImports(source)) {
            const resolved = resolve(dirname(file), target);
            let dependency;
            try {
                dependency = readFileSync(resolved, 'utf8');
            } catch {
                failures.push(`${relative(ROOT, file)}: cannot read ${target}`);
                continue;
            }
            const exports = exportedNames(dependency);
            for (const name of specifiers) {
                if (!exports.has(name)) {
                    failures.push(
                        `${relative(ROOT, file)}: '${name}' is not exported by ${target}`,
                    );
                }
            }
        }
    }

    assert.deepEqual(failures, [], `Broken imports:\n${failures.join('\n')}`);
});
