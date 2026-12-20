# Security and privacy

## Report a vulnerability privately

Use [GitHub private vulnerability reporting](https://github.com/lexthirteen-ai/softagenda-mcp-demo/security/advisories/new) when **Security → Report a vulnerability** is available. If it is unavailable during private review, contact the maintainer who shared the review through the same private channel. Never put a security report in an issue, discussion or pull request.

Include the demo version or commit, Node version, expected behavior, observed impact and minimal steps using fictional samples. Remove credentials, notes, identifying details, local paths and transcripts. Unexpected network traffic, persistent writes by the server or input repeated in errors warrant a private report.

## Scope

Review the latest candidate on the main branch. There is no hosted endpoint or published package for this demo. It runs with the permissions of the account launching Node. The client controls conversation storage, form rendering and logs. Use only the supplied samples, even when a client accepts free text. Stop if the host hides the fictional-use warning or requests personal details.

The examples are fixed. They provide no diagnosis, treatment or safety assessment. A false `safety_flag` is a constant fixture value. No portal message is sent.
