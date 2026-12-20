# Contributing

Try [the examples](README.md) before proposing a change. Use the problem form for ordinary bugs. For a privacy or security concern, follow [the security policy](SECURITY.md). Never post notes, credentials, personal details, screenshots of conversations or local configuration.

Keep every example fictional and deterministic. Preserve the local stdio boundary, fixed choices and warnings. Include a regression test and document any visible change. The server must run without a package install.

Run `node --test test/*.test.mjs` and `node evals/first-run.mjs`. Check the [release procedure](docs/release.md) for the source inventory and SDK tests. Explain each changed digest in the pull request. Review any changed schema or lockfile separately. Do not submit generated archives, dependencies or local settings.
