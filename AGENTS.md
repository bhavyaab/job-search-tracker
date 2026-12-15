# Rules for coding agents

These rules apply to every agent working in this repository (Claude, Codex, Copilot, Cursor or any other) and to people too. Read this file before making any change, and follow it for the whole session. If a request conflicts with a rule here, stop and ask the owner (Bhavya Bharti) before going on.

## What this repository is

The public Claude plugin "Job search tracker" and its marketplace. Users install it with Customize → Plugins → Add marketplace → `bhavyaab/job-search-tracker`. What is on `main` ships to everyone and what is on `beta` ships to beta testers, so both change only through reviewed pull requests and must always work. See "Git, branches and environments".

## Folder structure

Keep this layout. Do not add top-level folders or move files without asking.

| Path | What goes there |
|---|---|
| `.claude-plugin/marketplace.json` | The marketplace file (one entry per plugin) |
| `plugins/job-search-tracker/.claude-plugin/plugin.json` | The plugin manifest, including the version |
| `plugins/job-search-tracker/skills/<skill-name>/SKILL.md` | One folder per skill |
| `plugins/job-search-tracker/skills/<skill-name>/assets/` | Files a skill publishes as they are (the tracker page) |
| `plugins/job-search-tracker/skills/<skill-name>/references/` | Longer instructions a skill reads (the refresh steps) |
| `tests/` | Automated tests (`tests/run.js`) |
| `.github/workflows/` | CI (`test.yml` runs on every push and pull request) |
| `CHANGELOG.md`, `README.md`, `LICENSE`, `AGENTS.md` | Repository documents |

Names are lowercase with hyphens (`job-search-tracker-setup`). Generated files (`node_modules/`, `tests/results.json`, `*.plugin`) stay out of git; see `.gitignore`.

## Single source of truth

Every shared value (a version, a name, a URL, a setting, a list) is set in exactly one place, and everything else reads it from there. Never type the same value into a second file.

- **Version:** `version` in `plugins/job-search-tracker/.claude-plugin/plugin.json`. Files that show it use `{{VERSION}}`.
- **Tracker URL:** never stored in the repository. Files that need it use `{{ARTIFACT_URL}}`.
- **A static file that cannot read a value at run time** (the page, the refresh steps) gets a `{{NAME}}` placeholder, and the skill that publishes the file fills it in from the source. Tests fill it the same way.
- **Only allowed copy:** the plugin `name` in plugin.json and in marketplace.json, because Claude requires them to match. Keep them identical.
- Before adding a constant, search for an existing one and reuse it.

## Engineering practices

- **Small, focused changes.** One purpose per commit. Do not mix a refactor with a feature or a fix.
- **Read before you change.** Understand the code and its tests first; follow the existing style and patterns.
- **Keep it simple.** Prefer plain, readable code over clever code. Do not add dependencies without asking.
- **No dead code.** No commented-out code, debugging output or unused files left behind.
- **Handle errors.** Fail with a clear message; never fail silently.
- **Keep docs in step.** When behaviour changes, update `README.md`, the skill's `SKILL.md` and `CHANGELOG.md` in the same commit.
- **Security and privacy.** No secrets, tokens, passwords, or personal data (phone, email, home address, residency, a user's tracker data) in the repository, tests or commit messages. Test data is made up (for example "Jane Doe").
- **Users' data stays in their own Claude account.** Never add analytics, tracking, a server, or a call that sends resume, settings, roles or notes outside the user's account. List every new outside service in `plugins/job-search-tracker/PRIVACY.md`.
- **Product rule.** The plugin and tracker never apply to jobs or submit anything on the user's behalf. Do not add features that do.

## Tests

- **Setup:** `npm install`, then `npx playwright install chromium`.
- **Run:** `npm test`. Every Claude service is replaced by an in-memory stand-in, so tests never touch real accounts.
- **Every change to behaviour gets a test** that fails before the change and passes after. For a bug fix, first write the test that reproduces the bug.
- **Before every commit, run the full suite 3 times.** All 3 runs must pass every test. One failed run means the change fails: find the cause and fix it, do not retry until green.
- **No timing guesses.** Wait for a condition (`waitForFunction`, `waitForSelector`), not a fixed delay, when checking something that animates or loads.
- **Never weaken or delete a test to make it pass.** If a test is wrong, explain why and get the owner's agreement first.
- CI (`.github/workflows/test.yml`) runs the same tests on every push; it must stay green.

## Versions and releases

- Version format `MAJOR.MINOR.PATCH`, with the meaning given at the top of `CHANGELOG.md`.
- To release: change `version` in plugin.json and add a `## X.Y.Z` section to `CHANGELOG.md` describing the change for users. Nothing else holds the version.
- Beta versions are `X.Y.Z-beta.N` (set when a change goes into `beta`); the prod version is `X.Y.Z`, set once in the release pull request from `beta` into `main`. Tag `main` with `vX.Y.Z` after the merge. Never move or delete an existing tag.
- Users bring their tracker up to date by saying "update my job search tracker", so describe user-visible changes plainly in the changelog.

## Git, branches and environments

Three environments, one branch each. Code moves only forward, and only through pull requests.

| Stage | Branch | What happens there | Who installs it |
|---|---|---|---|
| Alpha | `develop` | All everyday work: commit, test, fix | Developers (the repository folder itself) |
| Beta | `beta` | Changes that are ready are collected and validated together | Testers, through the beta marketplace |
| Prod | `main` | Released versions only | Everyone, through the main marketplace |

- **Never push to `beta` or `main`.** Both are protected: changes arrive only by pull request, with CI passing.
- **Work on `develop`.** Start each session in sync: `git checkout develop`, `git pull origin develop`, `git merge origin/beta`.
  One change per commit, the full suite passing 3 times, then `git push origin develop`.
- **Alpha → beta:** when a change is ready, open a pull request from `develop` into `beta`. After the owner merges it, set a new
  beta version in plugin.json (`X.Y.Z-beta.N`, next N) in that same pull request, so beta testers receive the update.
- **Validate in beta:** install the beta plugin, run the checks in `README.md` → Beta testing, and fix anything on `develop` (back through alpha → beta).
- **Beta → prod:** when beta is validated, one release pull request from `beta` into `main` carries everything together. In it,
  set the final version (`X.Y.Z`, no `-beta`) in plugin.json and write the `## X.Y.Z` CHANGELOG section for all the collected changes.
  After the owner merges it, tag `main` with `vX.Y.Z` and create the GitHub release.
- **Ask the owner before every commit, push and pull request.** Show what will change and the test results first. Only the owner merges.
- **Commit messages:** a short summary line in the imperative ("Make plugin.json the only source of the version"), then a blank line and the why.
- **Author:** Bhavya Bharti. An agent may add a `Co-Authored-By:` line for itself.
- **Never rewrite published history** (`main`, `beta`, tags, the Initial commit `a592586`). No force-push.
- Keep local-only notes (`CLAUDE.local.md`, patches, scratch files) out of commits.

## Before you finish, check

1. The change does what was asked and nothing more.
2. No value is duplicated; placeholders are filled from their source.
3. Tests cover the change; the full suite passed 3 times out of 3.
4. README, SKILL.md and CHANGELOG are updated where behaviour changed.
5. No personal data, secrets or generated files are in the diff.
6. The owner has seen the change and agreed to commit and push.
7. The change is on `develop` and moves to `beta`, then `main`, only through pull requests.
