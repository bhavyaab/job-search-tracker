# Job search tracker plugin for Claude

A private job search tracker page that lists roles matching your resume at your dream companies and in your locations, tracks applications and interviews, and refreshes on a schedule (paid plans) or when you ask (any plan).

## Your data stays in your account

The plugin has no server. Your tracker, resume and job data are stored only in your own Claude account; nothing is sent to the plugin's author or shared with anyone. Details: [Privacy](plugins/job-search-tracker/PRIVACY.md).

## Install

In Claude, open **Customize → Plugins → Add → Add marketplace** and enter `bhavyaab/job-search-tracker`. Then add **Job search tracker**. New versions arrive from here, so you don't need to upload files.

Then start a new chat and say **"set up my job search tracker"**.

## Update an existing tracker

After a new version arrives, say **"update my job search tracker"** in a new chat. The page and its scheduled refresh are brought up to date; your resume, lists and roles are kept. See [CHANGELOG.md](CHANGELOG.md) for what changed.

## Develop

- Rules for anyone changing this repository, people or coding agents: [AGENTS.md](AGENTS.md)
- Plugin source: `plugins/job-search-tracker`
- Tests: `npm install && npx playwright install chromium && npm test` (every Claude service is replaced by an in-memory stand-in; nothing real is touched)
- Releasing: change `version` in `plugins/job-search-tracker/.claude-plugin/plugin.json` (the only place it is kept) and add a `## X.Y.Z` section to CHANGELOG.md. The page and the refresh steps say `{{VERSION}}`, which setup fills in from plugin.json; the test workflow checks this.

## Single source of truth

Every shared value (a version, a name, a URL, a setting) is set in exactly one place, and everything else reads it from there. Never type the same value into a second file.

- **Version:** `version` in `plugins/job-search-tracker/.claude-plugin/plugin.json`. Files that show it use the `{{VERSION}}` placeholder, which setup fills in from plugin.json; tests fill it the same way.
- **Tracker URL:** never stored in the plugin. Files that need it use `{{ARTIFACT_URL}}`, which setup and refresh fill in.
- **When a value can't be read at run time** (a static file with no build step, like the page or the refresh steps), use a `{{NAME}}` placeholder and have the skill that publishes the file fill it in from the source.
- **The one allowed copy:** the plugin's `name` appears in both plugin.json and marketplace.json, because Claude requires the marketplace entry name to match the plugin's own name. Keep them identical.
- The test workflow fails if a hard-coded version comes back.

## License

MIT. See [LICENSE](LICENSE).
