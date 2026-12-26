import { spawnSync } from 'node:child_process';

function git(args, cwd) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.error) {
    throw new Error(
      result.error.code === 'ENOENT' ? 'git was not found on PATH' : result.error.message,
    );
  }
  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || `git exited with status ${result.status}`);
  }
  return result.stdout;
}

/**
 * Lists staged paths relative to the repository root. Deleted files are left
 * out, since committing the removal of a secret file is not a problem.
 */
export function stagedFiles(cwd = process.cwd()) {
  // Outside a repository "git diff" complains about --cached instead of the
  // missing repository, so check for one first.
  git(['rev-parse', '--git-dir'], cwd);
  return git(
    ['diff', '--cached', '--name-only', '--no-relative', '--diff-filter=d', '-z'],
    cwd,
  )
    .split('\0')
    .filter(Boolean);
}
