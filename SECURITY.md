# Security

## Protections

- The public page is plain files. The database and the AI run in the tab, so no text is sent anywhere.
- Its content policy only allows files from its own address. The AI model and its runtime are served from there too.
- The API checks every field, uses parameters in every query and limits each request to 16 KB.
- An error never shows internal details.
- Versions are locked. The build stops if a package has a known vulnerability. Installation scripts do not run.
- GitHub Actions are pinned to full commit hashes and receive only the permissions they need.

## Accepted risks

- **Medium:** the API has no login. The name of the teacher comes from a header. It refuses to start in production, it only listens on the local computer, and it is not deployed.
- **Low:** the content policy allows WebAssembly, which the database and the AI need. It does not allow `eval` of JavaScript.
- **Low:** GitHub Pages does not allow custom headers, so another site could show this page in a frame. There is nothing of value to misuse.

## Report a problem

Use **Security > Report a vulnerability** in this repository. Please do not open a public issue.
