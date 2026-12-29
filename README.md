# gitignore-audit

Prints a warning when a file that usually holds secrets is staged in git. Run it by hand or from a pre-commit hook.

It has no dependencies and makes no network requests.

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

```console
$ git add .
$ npx gitignore-audit
warning: .env matches .env (environment file)
warning: certs/server.key matches *.key (private key)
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

## What it matches

| Pattern | Usually is |
| --- | --- |
| `.env` | environment file |
| `*.pem` | PEM key or certificate |
| `*.key` | private key |
| `id_rsa` | SSH private key |
| `credentials.json` | API credentials |
| `*.p12` | PKCS#12 key store |
| `service-account*.json` | cloud service account key |

Patterns are compared with the file name in any folder, ignoring case.

## Limits

- It looks at file names only. A password inside `config.js` will not be noticed. Use a content scanner such as gitleaks for that.
- It checks staged files only, not past commits or files already tracked and unchanged.
- The list is short and fixed. `.env.local` and `id_ed25519` are not on it yet, and you cannot add your own patterns.
- Some matches will be harmless, such as a public certificate in a `.pem` file. Use `--ignore` to allow that exact path.
- Despite the name, it does not read or check your `.gitignore`.

## License

MIT
