<div align="center">

# gitignore-audit

**Catch secret files before they reach your git history.**

[![npm](https://img.shields.io/npm/v/gitignore-audit)](https://www.npmjs.com/package/gitignore-audit)
[![Test](https://github.com/chrlesbe/gitignore-audit/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/chrlesbe/gitignore-audit/actions/workflows/test.yml)
![Node.js 20+](https://img.shields.io/badge/node-%3E%3D20-339933?logo=nodedotjs&logoColor=white)
![No dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
[![MIT license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Install](#install) · [Usage](#usage) · [Pre-commit hook](#pre-commit-hook) · [What it matches](#what-it-matches) · [Limits](#limits)

</div>

---

A `.env` or a private key is easy to stage by accident and painful to remove once committed. `gitignore-audit` checks the names of your staged files and warns you while it is still easy to fix. Despite the name, it does not read or check your `.gitignore`.

```console
$ npx gitignore-audit
warning: .env matches .env (environment file)
warning: certs/server.key matches *.key (private key)
```

- One command, nothing to configure
- No dependencies and no network requests of its own
- Exit code 1 on a match, so a pre-commit hook can stop the commit
- `--json` output for scripts

## Install

You need Node.js 20 or newer, and git on your PATH.

```sh
npm install --save-dev gitignore-audit
```

Or run it once without installing:

```sh
npx gitignore-audit
```

## Usage

Stage your changes, then run the check:

```sh
git add .
npx gitignore-audit
```

It prints nothing when there are no matches.

If a warning is right, unstage the file and add it to `.gitignore`:

```sh
git rm --cached .env
echo ".env" >> .gitignore
```

If a match is a file that is safe to commit, such as a public certificate, allow that one path and keep the check for everything else:

```sh
npx gitignore-audit --ignore certs/ca.pem --ignore test/fixtures/fake.key
```

Ignored paths are left out of the text and JSON output and do not affect the exit code. Paths are exact and relative to the root of the repository; there are no patterns.

`git rm --cached` leaves the file on disk. If git already tracked the file, its old versions stay in the history, so change the secret as well.

### Flags

| Flag | Effect |
| --- | --- |
| `--list-rules` | Show patterns and reasons outside or inside a repository. Add `--json` for a JSON array. |
| `--warn-only` | Print warnings but exit 0 |
| `--ignore PATH` | Skip this exact path, relative to the repository root. Repeat it for several paths |
| `--json` | Print the result as JSON |
| `-h`, `--help` | Show the help text |
| `-v`, `--version` | Show the version |

### Exit codes

| Code | Meaning |
| --- | --- |
| 0 | No match, or `--warn-only` was used |
| 1 | At least one match |
| 2 | The check could not run, for example outside a git repository or with an unknown flag |

### JSON output

```json
{
  "checked": 2,
  "matches": [
    {
      "path": ".env",
      "rule": ".env",
      "reason": "environment file"
    }
  ]
}
```

`checked` is the number of staged files checked, not counting deletions or `--ignore` paths. Paths are relative to the root of the repository. When the check cannot run, the error goes to stderr and no JSON is printed.

### Pre-commit hook

Install the package in your project, then put this in `.git/hooks/pre-commit`:

```sh
#!/bin/sh
npx --no-install gitignore-audit
```

On macOS and Linux, make it executable with `chmod +x .git/hooks/pre-commit`. A match now stops the commit. To commit anyway, use `git commit --no-verify`, which skips all pre-commit hooks.

#### Share the hook with your team

Git does not commit `.git/hooks`, so that hook only runs on your machine. To share it, save the same script as `.githooks/pre-commit`, then make it executable and stage it:

```sh
chmod +x .githooks/pre-commit
git add --chmod=+x .githooks/pre-commit
```

After you commit it, each person runs this once in their clone:

```sh
git config core.hooksPath .githooks
```

Git then ignores the hooks in `.git/hooks`. If the project already uses [Husky](https://typicode.github.io/husky/), add `npx --no-install gitignore-audit` to `.husky/pre-commit` instead.

## What it matches

| Pattern | Usually is |
| --- | --- |
| `.env`, `.env.local`, `.env.*.local`, `.env.development`, `.env.production`, `.env.staging` | environment file |
| `*.pem` | PEM key or certificate |
| `*.key` | private key |
| `id_rsa`, `id_ed25519`, `id_ecdsa`, `id_dsa` | SSH private key |
| `credentials.json` | API credentials |
| `*.p12` | PKCS#12 key store |
| `service-account*.json` | cloud service account key |
| `.netrc` | network login credentials |
| `.pgpass` | PostgreSQL passwords |
| `.pypirc` | Python package upload credentials |

Patterns are compared with the file name in any folder, ignoring case. The `.env.*.local` pattern catches machine-specific files such as `.env.production.local` and `.env.development.local`. Shared test defaults (`.env.test`) and templates such as `.env.example`, `.env.sample` and `.env.template` are left alone.

## Limits

- It looks at file names only. A password inside `config.js` will not be noticed. Use a content scanner such as gitleaks for that.
- It checks staged files only, not past commits or files already tracked and unchanged.
- The list is short and fixed. Other environment file suffixes are not on it yet, and you cannot add your own patterns.
- Some matches will be harmless, such as a public certificate in a `.pem` file. Use `--ignore` to allow that exact path.

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) to run the tests or add a pattern.

## License

[MIT](LICENSE)
