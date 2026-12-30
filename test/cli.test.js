import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { patterns } from '../src/patterns.js';
import { printable } from '../src/cli.js';

const bin = fileURLToPath(new URL('../bin/gitignore-audit.js', import.meta.url));

// Drop GIT_* so the tests never touch the outer repository when run from a hook.
const env = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.toUpperCase().startsWith('GIT_')),
);

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'gitignore-audit-'));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function repo(t) {
  const dir = tempDir(t);
  const git = (...args) => execFileSync('git', args, { cwd: dir, env, stdio: 'pipe' });
  git('init', '-q');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'core.hooksPath', '.no-hooks');
  const write = (path) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), 'placeholder\n');
  };
  const stage = (path) => {
    write(path);
    git('add', '-f', '--', path);
  };
  return { dir, git, write, stage };
}

const cli = (cwd, ...args) =>
  spawnSync(process.execPath, [bin, ...args], { cwd, env, encoding: 'utf8' });

test('exits 0 and prints nothing when nothing is staged', (t) => {
  const { status, stdout } = cli(repo(t).dir);
  assert.equal(status, 0);
  assert.equal(stdout, '');
});

test('exits 1 with one line per match', (t) => {
  const { dir, stage } = repo(t);
  stage('.env');
  stage('certs/server.key');
  stage('index.js');
  const { status, stdout } = cli(dir);
  assert.equal(status, 1);
  assert.equal(
    stdout,
    'warning: .env matches .env (environment file)\n' +
      'warning: certs/server.key matches *.key (private key)\n',
  );
});

test('warns about staged environment variants but not templates', (t) => {
  const { dir, stage } = repo(t);
  stage('app/.env.local');
  stage('.env.production');
  stage('.env.example');
  stage('app/.env.sample');
  stage('.env.template');
  const { status, stdout } = cli(dir, '--json');
  assert.equal(status, 1);
  assert.deepEqual(JSON.parse(stdout), {
    checked: 5,
    matches: [
      { path: '.env.production', rule: '.env.production', reason: 'environment file' },
      { path: 'app/.env.local', rule: '.env.local', reason: 'environment file' },
    ],
  });
});

test('--warn-only still prints but exits 0', (t) => {
  const { dir, stage } = repo(t);
  stage('.env');
  const { status, stdout } = cli(dir, '--warn-only');
  assert.equal(status, 0);
  assert.match(stdout, /^warning: \.env /);
});

test('--json prints the matches and keeps exit code 1', (t) => {
  const { dir, stage } = repo(t);
  stage('.env');
  stage('index.js');
  const { status, stdout } = cli(dir, '--json');
  assert.equal(status, 1);
  assert.deepEqual(JSON.parse(stdout), {
    checked: 2,
    matches: [{ path: '.env', rule: '.env', reason: 'environment file' }],
  });
});

test('--json prints an empty list when clean, and works with --warn-only', (t) => {
  const { dir, stage } = repo(t);
  assert.deepEqual(JSON.parse(cli(dir, '--json').stdout), { checked: 0, matches: [] });
  stage('.env');
  const { status, stdout } = cli(dir, '--json', '--warn-only');
  assert.equal(status, 0);
  assert.equal(JSON.parse(stdout).matches.length, 1);
});

test('--ignore skips exact paths, once or several times', (t) => {
  const { dir, stage } = repo(t);
  stage('certs/ca.pem');
  stage('test/fixtures/fake.key');
  stage('certs/server.key');
  const one = cli(dir, '--ignore', 'certs/ca.pem');
  assert.equal(one.status, 1);
  assert.doesNotMatch(one.stdout, /ca\.pem/);
  assert.match(one.stdout, /fake\.key/);
  const several = cli(dir, '--ignore', 'certs/ca.pem', '--ignore', 'test/fixtures/fake.key', '--ignore', './certs/server.key');
  assert.equal(several.status, 0);
  assert.equal(several.stdout, '');
  const json = cli(dir, '--json', '--ignore', 'certs/ca.pem', '--ignore', 'test/fixtures/fake.key', '--ignore', 'certs/server.key');
  assert.equal(json.status, 0);
  assert.deepEqual(JSON.parse(json.stdout), { checked: 0, matches: [] });
  // A different folder with the same file name is not ignored.
  assert.equal(cli(dir, '--ignore', 'other/ca.pem').status, 1);
});

test('ignores files that are not staged', (t) => {
  const { dir, write } = repo(t);
  write('.env');
  assert.equal(cli(dir).status, 0);
});

test('ignores committed files and staged deletions', (t) => {
  const { dir, git, stage } = repo(t);
  stage('.env');
  git('commit', '-qm', 'add');
  assert.equal(cli(dir).status, 0);
  git('rm', '-q', '.env');
  assert.equal(cli(dir).status, 0);
});

test('catches a file renamed to a secret name', (t) => {
  const { dir, git, stage } = repo(t);
  stage('settings.txt');
  git('commit', '-qm', 'add');
  git('mv', 'settings.txt', '.env');
  assert.equal(cli(dir).status, 1);
});

test('checks the whole repository from a subdirectory', (t) => {
  const { dir, git, stage } = repo(t);
  git('config', 'diff.relative', 'true');
  stage('.env');
  stage('src/index.js');
  const { status, stdout } = cli(join(dir, 'src'));
  assert.equal(status, 1);
  assert.match(stdout, /^warning: \.env /);
});

test('handles spaces and non-ASCII names', (t) => {
  const { dir, stage } = repo(t);
  stage('my certs/clé.pem');
  assert.match(cli(dir).stdout, /^warning: my certs\/clé\.pem /);
});

test('escapes control characters in names', () => {
  assert.equal(printable('a\n\u001b[31m.pem'), 'a\\x0a\\x1b[31m.pem');
});

test('exits 2 outside a git repository', (t) => {
  const { status, stdout, stderr } = cli(tempDir(t));
  assert.equal(status, 2);
  assert.equal(stdout, '');
  assert.match(stderr, /not a git repository/);
});

test('exits 2 on an unknown flag', (t) => {
  const { status, stderr } = cli(tempDir(t), '--nope');
  assert.equal(status, 2);
  assert.match(stderr, /--nope/);
});

test('--help and --version work outside a repository', (t) => {
  const dir = tempDir(t);
  assert.match(cli(dir, '--help').stdout, /--ignore PATH/);
  assert.match(cli(dir, '--version').stdout, /^\d+\.\d+\.\d+\n$/);
});

test('--list-rules works outside a repository in text and JSON', (t) => {
  const dir = tempDir(t);
  const text = cli(dir, '--list-rules');
  assert.equal(text.status, 0);
  assert.deepEqual(text.stdout.trim().split('\n'), patterns.map(({ pattern, reason }) => `${pattern}: ${reason}`));
  const json = cli(dir, '--list-rules', '--json');
  assert.equal(json.status, 0);
  assert.deepEqual(JSON.parse(json.stdout), patterns);
});
