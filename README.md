# Job search tracker plugin for Claude

A private job search tracker page that lists roles matching your resume at your dream companies and in your locations, tracks applications and interviews, and refreshes on a schedule (paid plans) or when you ask (any plan).

## Install

In Claude, open **Customize → Plugins → Add → Add marketplace** and enter `bhavyaab/job-search-tracker`. Then add **Job search tracker**. New versions arrive from here, so you don't need to upload files.

Then start a new chat and say **"set up my job search tracker"**.

## Update an existing tracker

After a new version arrives, say **"update my job search tracker"** in a new chat. The page and its scheduled refresh are brought up to date; your resume, lists and roles are kept. See [CHANGELOG.md](CHANGELOG.md) for what changed.

## Develop

- Plugin source: `plugins/job-search-tracker`
- Tests: `npm install && npx playwright install chromium && npm test` (every Claude service is replaced by an in-memory stand-in; nothing real is touched)
- Releasing: bump the version in `plugins/job-search-tracker/.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, the page's `appVer` line and the first line of `refresh-steps.md`, and add a CHANGELOG entry. The test workflow checks they all match.

## License

MIT. See [LICENSE](LICENSE).
