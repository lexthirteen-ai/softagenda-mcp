# Verify a source candidate

Use a clean checkout, Python 3.10 or newer, Node.js 22.18 or newer and a POSIX shell. This repository contains a local demo only. The server needs no credentials, accounts, package install or network connection. Running the optional SDK check below requires npm and access to the locked packages.

## Verify the exact files

From the repository root, create a temporary output directory outside the checkout. The builder checks every file against [the inventory](../release/files.json), excluding the root Git directory and listing the inventory itself only in the ZIP. Review the inventory diff and commit identity separately. A checksum alone cannot establish who approved a change.

```sh
set -eu
work=$(mktemp -d)
python3 -B scripts/test_release.py
python3 -B scripts/release.py "$work/rc"
root="$work/rc/softagenda-mcp-demo"
(
  cd "$root"
  node --test test/*.test.mjs
  node evals/first-run.mjs > "$work/actual.txt"
  diff -u docs/first-run.txt "$work/actual.txt"
)
cp -R "$root/scripts/verification" "$work/client"
npm ci --prefix "$work/client" --ignore-scripts --no-audit --no-fund
node "$work/client/check-client.mjs" "$root"
(cd "$work/rc" && shasum -a 256 -c SHA256SUMS)
```

On Linux, `sha256sum -c SHA256SUMS` also works. The SDK client checks discovery, exact input and output schemas, fixed examples, refusals, ping and shutdown. To review dependency advisories separately, run `npm audit --prefix "$work/client"`.

## Review checklist

1. Start with a fresh clone. Inspect the entire history, author metadata, file modes, URLs and diffs. Check for secrets and personal information in source, workflow logs and the extracted ZIP.
2. Review each new or changed file before editing `release/files.json`. Add only approved relative paths and their SHA-256 digests, in sorted order. Keep generated output and dependencies outside this repository. Review any change to `scripts/verification/tools.json` against the fictional samples.
3. Require clean CI on both Node lines. Independently reproduce the archive, compare SHA-256 and run the examples in a local client. Check that the tool description and result warning remain visible. Use the terminal if a client hides them.
4. Confirm MIT attribution, a private reporting route and owner approval for the destination, commit and digest. After any approved visibility change, verify anonymous access, reporting availability, branch protections and a fresh clone. Stop distribution if any check fails.
5. Publishing a tag, downloads, packages, listings or hosted services requires a separate decision. CI only verifies the source.

If a problem is found, pause distribution, notify the maintainer privately and issue a reviewed replacement. Treat an exposed credential as compromised and revoke it immediately.
