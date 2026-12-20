# Security and privacy

## Report a vulnerability privately

Use [GitHub private vulnerability reporting](https://github.com/lexthirteen-ai/softagenda-mcp/security/advisories/new) or open **Security → Report a vulnerability** in this repository. Sign in to GitHub to submit a report. Never put a security report in an issue, discussion or pull request.

Include the beta version or commit, Node version, expected behavior, observed impact and minimal steps using fictional samples. Remove credentials, notes, identifying details, local paths and transcripts. Unexpected network traffic, persistent writes by the server or input repeated in errors warrant a private report.

## Scope

Review the latest beta on the main branch. There is no hosted endpoint or published package for this beta. It runs with the permissions of the account launching Node. The client controls conversation storage, form rendering and logs. Use only the supplied samples, even when a client accepts free text. Stop if the host hides the fictional-use warning or requests personal details.

The examples are fixed. They provide no diagnosis, treatment or safety assessment. A false `safety_flag` is a constant fixture value. No portal message is sent.
