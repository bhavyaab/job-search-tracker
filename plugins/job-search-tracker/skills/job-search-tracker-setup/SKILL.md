---
name: job-search-tracker-setup
description: Sets up a personal job search tracker page on any Claude plan. On plans with scheduled tasks it refreshes on a schedule; on plans without them, such as Free, it still builds the full page and refreshes when asked. Use when the user says "set up my job search tracker", "set up my job tracker", "create a job tracker", "track my job applications", "find jobs for me every day", asks to rebuild their tracker, or says "update my job search tracker" after a plugin update.
---

# Set up a job search tracker

Always build the tracker. Missing scheduled tasks is never a reason to stop or to offer a simpler page instead: use manual mode (see Requirements).

Give the user their own job search tracker: a private page that walks them through setup, then lists roles matching their resume (dream companies plus new openings from the last 24 hours), tracks what they applied to and their active interviews. A scheduled task, which belongs to them, refreshes the list on the schedule they pick on the page. Each user gets their own page and task, so nobody else's data is shared.

The page does the setup itself. Opened for the first time, it shows a "Set up your job search tracker" checklist:
1. upload a resume
2. add dream companies or target roles
3. add a location
4. set a schedule
5. press Refresh now

Refresh now stays off until the first four are done (in manual mode, the first three, then the user asks Claude to refresh). The job lists stay hidden until the first refresh finishes. So do not ask the user for companies, roles, locations or times in chat; they enter them on the page.

The page template is `assets/job-search-tracker.html` in this skill's folder. The refresh instructions are `${CLAUDE_PLUGIN_ROOT}/skills/job-search-tracker-refresh/references/refresh-steps.md`. The plugin version is the `version` field in `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`, the only place it is kept; wherever a file has `{{VERSION}}`, replace it with that value.

The refresh builds a slim `config/jobIndex` document with one row per job (id, company, title, status, added, applied, heard, updated, payMin, payMax, archived). It does not store prep plans, answers, notes or next steps in the index. Also keep `config/seen` and the resume summary in `config/settings`; they keep refreshes small. On first use, if `config/jobIndex` is missing, read the existing `jobs` collection once, build the index safely, and do not overwrite live job records.

## Requirements

This needs the Artifact tool (with the `db`, `user` and `assets` capabilities) and the `db_*` database tools. Find the database tools with ToolSearch if they are deferred. If either is not available, say so plainly and stop: the tracker cannot work without them.

The scheduled task tools (`create_trigger`) are needed only for automatic refreshes. Search for them with ToolSearch. If they are not available, or `create_trigger` fails because the user's plan does not include scheduled tasks, use **manual mode**: still build the tracker, skip the scheduled task, and refreshes run when the user says "refresh my job search tracker" in a chat. Never stop setup just because scheduled tasks are missing.

If the user already has a tracker (they paste its link, or the Artifact tool's `list` action finds one titled "Job search tracker"), do not make a second one: offer to open it, or to change it as they ask (read its `config/settings`, update it, and use `update_trigger` with its `triggerId`). If it is in manual mode (`manual: true`, no `triggerId`) and `create_trigger` is now available, offer to add automatic refreshes: do step 2, republish the page to its URL from `assets/job-search-tracker.html` with the full capabilities from step 1, and `update` its settings (pinned to the doc's version) with `{"triggerId": "<id>", "manual": {"__delete__": true}}`.

## Updating an existing tracker to the latest design

When the user says "update my job search tracker" (or asks to get the new design after updating the plugin), do not build a new tracker. Find their tracker (a link they paste, or the Artifact tool's `list` action, title "Job search tracker"). Read it with the Artifact tool, then republish `assets/job-search-tracker.html` to its URL, with only `{{VERSION}}` filled in, as the new version. Omit `capabilities` so the page keeps the ones it has. If the publish is refused because a newer version exists, publish the template again to the same URL; the user's data lives in the page's database, not in the page, so nothing is lost. Do not touch the database or the scheduled task. If the scheduled task's prompt came from an older plugin version, `update_trigger` its prompt with the current `refresh-steps.md` (with `{{ARTIFACT_URL}}` and `{{VERSION}}` filled in). VERSIONS: the page shows its version at the bottom ("Job search tracker v…", element id appVer) and the scheduled task's prompt starts with "(Refresh steps v…)". Compare both with this plugin's version from plugin.json. Republish the page only if its version is older, and update the task's prompt only if its version is older or missing; say which ones you updated, with old and new version numbers. Then tell the user in one line that the page now has the latest design and their data is unchanged. Then offer, in one short question, to pin it to their sidebar if they want it one click away; pin it with the Artifact tool's `pin` action if they say yes.

## Steps

### 0. Choose where the tracker lives

A project keeps all job search chats and the scheduled refresh runs together. A chat can see only the project it is in. It cannot list the user's other projects, create a project, or move anything into one. So offer a short choice, and never block setup on it.

1. Find out whether this chat is inside a project. It is when the session's context names an attached project, or when a project tool is available (for example a `Projects` tool whose `project_info` returns a project name). Otherwise treat the chat as not in a project.
2. Ask one question, with AskUserQuestion if it is available, otherwise in plain text:
   - **In a project:** "Set up your job search tracker in the <project name> project?"
     - "Yes, use this project": continue with step 1.
     - "Use a different project": tell the user to open that project, start a new chat inside it, and say "set up my job search tracker". Then stop without building anything.
   - **Not in a project:** "Keep your job search together in a project? A project groups your job search chats and the daily refresh runs in one place. The tracker works without one."
     - "Create a project first": tell the user to create a project in Claude (for example named "Job search tracker"), start a new chat inside it, and say "set up my job search tracker". Then stop without building anything.
     - "Continue without a project": continue with step 1.
3. If the user asked to skip questions, or nobody is there to answer, continue in the current chat, in its project if it has one.

### 1. Publish the page

1. Load the `artifact-capabilities` skill if it is listed, and follow its rules.
2. Copy `assets/job-search-tracker.html` into the working directory and replace `{{VERSION}}` with the plugin version; change nothing else. Publish it with the Artifact tool as a new artifact, title "Job search tracker", icon "briefcase", with these capabilities:

   ```json
   {"db": {}, "user": {}, "assets": {}, "mcp": {"servers": [{"server": "Claude Code Remote", "tools": ["fire_trigger", "update_trigger"]}]}}
   ```

   In manual mode, leave out `mcp`: `{"db": {}, "user": {}, "assets": {}}`.

3. Keep the artifact URL from the result.
4. Pin it (always ask; never skip this step): ask one short question, with AskUserQuestion if it is available, "Pin your job search tracker to your Claude sidebar so it's always one click away?" with "Yes, pin it (Recommended)" first and "No". If they say yes, call the Artifact tool's `pin` action with the artifact URL, and say in the hand-over that it is pinned. If they asked for pinning up front, pass `pin: true` on the publish instead of asking. If nobody is there to answer, do not pin, and say in the hand-over how to ask for it ("pin my job search tracker").

### 2. Create the scheduled task, with no schedule yet

Skip this step in manual mode.

1. Read `refresh-steps.md` and replace `{{ARTIFACT_URL}}` with the artifact URL and `{{VERSION}}` with the plugin version.
2. Call `create_trigger` with:
   - name: "Job search tracker refresh"
   - prompt: the filled-in refresh steps
   - initiation: "human_request"
   - notifications: `{"push": true}`
   - **no** cron_expression and **no** run_once_at, so it only runs when the page asks. The page adds the schedule when the user presses Save schedule.
   - requires_local_device: leave unset (it runs in the cloud, so the user's computer can be off)

### 3. Link the task to the page

Use the appropriate `db_*` tool to set collection `config`, doc `settings` (it does not exist yet, so no if_version) to `{"triggerId": "<the new task's id>"}`. Write nothing else: every other setting starts empty, and the page's checklist fills it in.

In manual mode, write `{"manual": true}` instead. The page then shows the schedule controls turned off, marked "not on your Claude plan", and shows how to refresh from chat.

### 4. Hand it over

Tell the user, briefly:

- Their job search tracker is ready. Opening it shows a short setup checklist.
- The first time they press Save schedule or Refresh now, Claude asks them to allow the page to use the Claude Code Remote connector. They need to allow it.
- After the first refresh, which takes about 5–20 minutes, their job lists appear on their own. The tracker never applies to jobs or contacts anyone.

State which approval setting the scheduled task got (from create_trigger's result) in one sentence.

In manual mode, say instead, in plain words: their plan doesn't include scheduled tasks, so the tracker refreshes when they ask. After finishing the checklist they say "refresh my job search tracker" in any chat. If they move to a paid plan, saying "set up my job search tracker" again adds a refresh schedule to the same page. Skip the connector line.
