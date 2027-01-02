# Changelog

Versions follow [semantic versioning](https://semver.org/).

## Unreleased

- Warn about staged `.env.*.local` files, such as `.env.production.local`, while leaving `.env.test` alone.

## 0.2.0 - 2026-12-30

- Recognize the default Ed25519, ECDSA and DSA private key names.
- List the active patterns and reasons with `--list-rules`, including JSON output.
- Warn about `.netrc`, `.pgpass` and `.pypirc` credential files.
- Warn for staged `.env.local`, `.env.development`, `.env.production` and `.env.staging` files without warning on environment templates.
- Skip exact paths with `--ignore`.

## 0.1.0 - 2026-12-26

First release.

- Checks staged file names against seven patterns
- `--warn-only` and `--json` flags
- Exit code 1 on a match, 2 when the check cannot run
