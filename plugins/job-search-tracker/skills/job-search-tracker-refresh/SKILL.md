---
name: job-search-tracker-refresh
description: Refreshes a job search tracker page now, finding new matching roles and cleaning up old ones. Use when the user says "refresh my job search tracker", "refresh my job tracker", "find new jobs now", "update my job list", "re-rate my jobs against my new resume", when a scheduled task asks to refresh a job tracker, or when the user asks Claude to write their answer for a role on the tracker.
---

# Refresh a job search tracker

1. Find the tracker's URL: from the user's message, from a scheduled task prompt, or with the Artifact tool's `list` action (title "Job search tracker"). If there are several, ask which one.
2. Read `references/refresh-steps.md` in this skill's folder, replace `{{ARTIFACT_URL}}` with the tracker's URL and `{{VERSION}}` with the `version` in `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`, and carry out every step exactly as written.
3. If the user asked from chat, end with the one-line summary the steps describe and say the page updates on its own.
4. If this chat already had a long conversation before the refresh, add one line: starting a new chat for each refresh uses less of their Claude usage.

## Saving prep plans

When Claude creates or selects a prep plan for a role, save the plan's HTTPS URL to that job's `prepLink` field with an update pinned to the job document's version. Never overwrite an existing `prepLink`; if the page or user asks for a replacement, ask first.

## Writing one answer

When the user asks for the "why this company + this role" answer for one role ("write my answer for <role> at <company>"), find that row in the tracker's jobs collection, read the resume it was rated against (ratedWith; full text), fetch the posting, and write the answer exactly as STEP 4 of the refresh steps describes. Save it to that row's `answer` with an "update" pinned to its version, show it in chat, and change nothing else.

Never apply to a job, contact anyone or submit anything on the user's behalf.
