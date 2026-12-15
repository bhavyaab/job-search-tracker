# Job search tracker

A personal job search tracker that runs inside Claude.

**Your data stays in your account.** The plugin has no server: your tracker, resume and job data are stored only in your own Claude account and are never sent to the plugin's author or shared. See [PRIVACY.md](PRIVACY.md).

## What you get

- **A private page** with:
  - roles at your dream companies
  - new roles from the last 24 hours that match your resume
  - a match tag (Strong, Medium, ...) and a Target role badge on each role
  - a ready-to-paste "why this company + this role" answer for each role
  - notes and an Applied list, kept for 3 weeks
  - Active interviews with stage, date and next steps
  - "Not moving forward" (after interviews) and "Application rejected" lists
- **A daily refresh** that runs in the cloud, even when your computer is off, on a time, frequency (daily, weekdays, once a week on the day you pick, and more) and time zone you choose.
- **Older roles**: roles that drop off the lists are kept for 3 weeks in a collapsed list, in case you applied without marking it.
- **Settings on the page** for dream companies, companies to skip, target roles and locations (city, metro area, state, country or remote, with on-site, hybrid or remote work styles).

## Getting started

Tip: to keep all your job search chats and refresh runs in one place, create a project first (for example "Job search tracker") and run setup from a chat inside it. Setup asks about this too, and the tracker also works without a project.

1. Install the plugin and say: **"Set up my job search tracker"**. Setup first asks whether to use the project you're in or make one.
2. Open your new page and follow its checklist:
   - upload your resume (PDF, Word .docx, Markdown or text)
   - add dream companies or target roles
   - add a location
   - set a refresh schedule
3. Press **Refresh now** (allow the Claude Code Remote connector when asked). On a plan without scheduled tasks, say **"Refresh my job search tracker"** in a chat instead.

Your job lists appear after the first refresh finishes.

To refresh from chat, say **"Refresh my job search tracker"**.

## Skills

| Skill | What it does |
|---|---|
| job-search-tracker-setup | Creates your page, saves your settings and schedules the daily refresh |
| job-search-tracker-refresh | Runs a refresh now, or when the schedule fires |

## Requirements

You need a Claude plan with artifacts. Each refresh uses some of your Claude usage.

- **Paid plans with scheduled tasks:** the tracker refreshes on the schedule you pick, and you can press Refresh now on the page.
- **Plans without scheduled tasks, such as Free:** the tracker works in manual mode. Everything on the page works, but refreshes run when you say "refresh my job search tracker" in a chat. If you upgrade later, say "set up my job search tracker" again to add a schedule to the same page.

## Privacy

Your page, resume and job list belong to your account. Nothing is shared unless you share the page yourself. The tracker never applies to jobs or contacts anyone.
