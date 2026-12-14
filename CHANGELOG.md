# Changelog

Versions follow these rules:
- **Major (1.0 → 2.0):** changes how saved data is stored, so existing trackers need converting.
- **Minor (0.12 → 0.13):** new features.
- **Patch (0.12.1 → 0.12.2):** fixes and wording changes.

After installing a new version, say "update my job search tracker" in a new chat to bring an existing tracker page and its scheduled refresh up to date. Your data is kept.

## 0.17.0
- Reduced refresh usage by reading a slim job index and only opening full job records when needed.
- Added saved prep-plan links to active interview cards and job lists.
- Added a small overall application and recruiter-engagement count to the page.
- Added per-run refresh statistics and 30-day seen-posting tracking.

## 0.16.0
- Removed the form-filling feature: the Fill application link and the skill that filled forms in the browser. The private Application answers bank stays, with a Copy link on each answer.

## 0.15.2
- Answer bank adds a residency or citizenship-status answer, with which option to pick on forms.

## 0.15.1
- Answer bank adds name, email, country, work address, name pronunciation, in-office and timeline questions.
- Filling a form notes every question that isn't company-specific in the answer bank for next time.
- Start date is kept as a rule; forms get only the calculated date.

## 0.15.0
- Application answers: a private answer bank in Settings (only the person who saves it can read it), with a Copy link on each answer, including where the resume file is on their computer.
- Fill application: in the Claude desktop app, roles not yet applied with a good link get a Fill application link that copies the request to paste into a chat.
- New skill: fills an application form in the browser from the answer bank and the role's answer, shows every field first, attaches the resume when the browser allows, and never submits.

## 0.14.1
- The refresh health log and alerts are now only on the owner's own tracker, not in the plugin. Plugin refreshes keep the self-check but no longer log runs.

## 0.14.0
- Refresh health log: every refresh records what it looked at, added, rejected and couldn't read; the page shows the last 10 under Settings → Refresh health.
- Alerts at the top of the page when something keeps failing: a site unreadable 3 refreshes in a row, 4 refreshes with nothing added, a schedule that stopped running, Refresh now that never finished, or many bad rows fixed.
- Self-check at the end of each refresh repairs or removes bad rows (missing fields, bad links, duplicates).
- When a refresh needs attention, its notification starts with "Needs attention:".

## 0.13.0
- The page shows its version at the bottom, and the refresh instructions carry a version stamp, so "update my job search tracker" updates only what is out of date.
- Tests exit with an error when any test fails, for automatic checks.

## 0.12.2
- Setup always asks to pin the tracker to the sidebar; updating offers it too.
- A missing posted date never rules a role out.
- If a dream company's careers site can't be read, the refresh looks for single postings on the company's own job site.
- The refresh summary reports, for each dream company, how many open roles it looked at and how many fit.

## 0.12.1
- Fixed: the plugin failed to upload because a skill description contained angle brackets.

## 0.12.0
- A hidden resume profile (titles, skills, years, summary) is built at the next refresh after each upload and removed with the resume; refreshes use it to search and rate.
- "Why this company" answers are written only for strong matches and target roles; other roles say how to ask for one ("write my answer for … at …").
- Refreshes read companies' open-job lists (Greenhouse, Lever, Ashby) before opening single postings.
- Manual refresh suggests starting a new chat, which uses less usage.

## 0.11.1
- Every refresh builds a search plan of 3 to 5 job titles from the resume and searches all of them; target roles are extra, never a filter.

## 0.11.0
- Link rule: apply links must be the job's own posting (company site, its own hiring system, or a LinkedIn job page for the open-roles list). Search pages, aggregators and careers home pages are refused.
- Every link is verified before a role is added and re-checked on each refresh.
- The page labels search-page and job-board links "Check link".

## 0.10.1
- Roles marked Applied move to the Applied list right away, which opens, scrolls to the role and highlights it.

## 0.10.0
- Same design as the main tracker: Settings with saved resumes, master and target-role resumes, status dropdown, collapsible sections.
- Wider search beyond target roles; roles with no posted date are kept as "Date not shown".
- Only live links are added.
- Company names typed in lowercase are capitalized.
- "Update my job search tracker" brings an existing page to the latest design.

## 0.9.1
- Setup says up front that it works on any plan.

## 0.9.0
- Manual mode for plans without scheduled tasks; "Refresh manually" and "Refresh schedule" tabs; "Needs Claude subscription" note on the schedule.

## 0.8.2
- Setup asks which project the tracker should live in.

## 0.8.1
- Removed application limits; added the "Application rejected" list.

## 0.8.0 and earlier
- First shareable version: setup checklist, scheduled refresh, dream companies, locations, applied and interview tracking.
