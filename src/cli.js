import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { patterns } from './patterns.js';
import { stagedFiles } from './git.js';
import { findMatches } from './match.js';

const HELP = `Usage: gitignore-audit [options]

Checks staged files against a list of names that usually hold secrets.

Options:
  --list-rules   show patterns and reasons without inspecting git
  --warn-only    print warnings but exit 0
  --ignore PATH  skip this exact path, relative to the repository root (repeatable)
  --json         print the result as JSON
  -h, --help     show this text
  -v, --version  show the version

Exit codes: 0 no match, 1 match found, 2 could not run
`;

const options = {
  'list-rules': { type: 'boolean' },
  'warn-only': { type: 'boolean' },
  ignore: { type: 'string', multiple: true },
  json: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
};

// File names may legally contain newlines and terminal escape codes.
export function printable(path) {
  return path.replace(
    /[\u0000-\u001f\u007f-\u009f]/g,
    (char) => `\\x${char.charCodeAt(0).toString(16).padStart(2, '0')}`,
  );
}

/** Runs the check and returns the exit code. */
export function run(args, { cwd, stdout = process.stdout, stderr = process.stderr } = {}) {
  try {
    const { values } = parseArgs({ args, options });

    if (values.help) {
      stdout.write(HELP);
      return 0;
    }
    if (values.version) {
      const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
      stdout.write(`${pkg.version}\n`);
      return 0;
    }

    if (values['list-rules']) {
      const list = values.json
        ? JSON.stringify(patterns, null, 2)
        : patterns.map(({ pattern, reason }) => `${pattern}: ${reason}`).join('\n');
      stdout.write(`${list}\n`);
      return 0;
    }

    const ignored = new Set((values.ignore ?? []).map((path) => path.replace(/^\.\//, '')));
    const files = stagedFiles(cwd).filter((path) => !ignored.has(path));
    const matches = findMatches(files);

    if (values.json) {
      stdout.write(`${JSON.stringify({ checked: files.length, matches }, null, 2)}\n`);
    } else {
      for (const { path, rule, reason } of matches) {
        stdout.write(`warning: ${printable(path)} matches ${rule} (${reason})\n`);
      }
    }
    return matches.length > 0 && !values['warn-only'] ? 1 : 0;
  } catch (error) {
    stderr.write(`gitignore-audit: ${error.message}\n`);
    return 2;
  }
}
