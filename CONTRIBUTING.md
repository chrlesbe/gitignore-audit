# Contributing

Bug reports and pull requests are welcome. For a new flag or a change in output, open an issue first so we can agree on how it should work.

## Setup

You need Node.js 20 or newer and git. There is nothing to install.

```sh
git clone https://github.com/chrlesbe/gitignore-audit.git
cd gitignore-audit
npm test
```

To try your copy on another repository, run this from inside it:

```sh
node /path/to/gitignore-audit/bin/gitignore-audit.js
```

## Where things are

- `src/patterns.js` holds the pattern list
- `src/match.js` compares paths with the patterns
- `src/git.js` asks git for the staged files
- `src/cli.js` handles flags, output and exit codes
- `test/` has the tests, which create throwaway repositories in your temp folder

## Adding a pattern

1. Add it to `src/patterns.js` with a short reason.
2. In `test/match.test.js`, add a path that should match and a similar one that should not.
3. Add it to the table in the README.

A pattern should name a file that nearly always holds a secret. If people often commit that file on purpose, it will cause too many false warnings.

## Pull requests

- Keep each one to a single change
- Add a test for any change in behaviour
- Add a line to `CHANGELOG.md` if users will notice the change
- Do not add runtime dependencies

Never put real secrets in tests or issues. Only file names matter here, so placeholder contents are enough.
