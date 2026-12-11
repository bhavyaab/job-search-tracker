---
name: job-search-tracker-apply
description: Fills in a job application form in the browser from the job search tracker's saved application answers, for the user to review and submit themselves. Use when the user says "fill the application for a role from my answers", "fill this application", or asks to draft or update their saved application answers.
---

# Fill a job application from saved answers

The user's rule: Claude never submits an application, never applies on their behalf and never contacts a company. Claude fills fields; the user reviews and presses Submit.

## Where things are

- The tracker is the user's "Job search tracker" artifact (find it with the Artifact tool's `list` action, or a link they give).
- Roles are in its `jobs` collection (company, role, apply, answer, ratedWith).
- Saved answers are private to the user, in collection `data/users/me`, doc `answers`, as `{values: {key: text}, updated}`. Keys: firstName, lastName, email, phone, country, location, workAddress, pronunciation, website, inOffice, timeline, residency (how to answer residency or citizenship-status questions and which option to pick), resumeFile (where the resume file is on the user's computer, e.g. C:\Users\name\Documents\Resume.pdf), linkedin, github, portfolio, phone, location, workAuth, sponsorship, notice, startDate, relocate, workStyle, salary, heardFrom, years, project, challenge, leaving, cover. Read and write them with ArtifactData.
- Resumes are in the `resumes` collection; use the one the role was rated against.

## Fill an application

1. Find the role in `jobs` by company and title. Take its `apply` link. If the link is a job board or aggregator (LinkedIn search, Built In, Dice, Indeed, Glassdoor and similar), first find the same job on the company's own site or hiring system and use that. Never use an aggregator's own "easy apply".
2. Open the link in the built-in browser (load the browser skill first if it is listed). If the site needs an account or sign-in, ask the user to sign in themselves and wait.
3. Read every field on the form, including dropdowns and required checkboxes.
4. Prepare an answer for each field:
   - facts from the saved answers;
   - the role's own `answer` for "why this company / why this role";
   - experience questions from the resume and the saved written answers, adjusted to this posting;
   - resume upload: use the file at `resumeFile`. If the browser tools can attach a file to the form's upload field, attach that file (with the user's OK, as part of step 6); if they can't, or the site uses its own file picker, tell the user the exact file to attach and leave that field for them. If `resumeFile` is empty, ask where the resume is and offer to save it;
   - optional demographic questions (race, gender, disability, veteran status): leave them for the user.
   - start date: the saved value is a rule (for example "30 days after accepting an offer"). When the field asks for a date, enter only the calculated date (the first Monday on or after today plus that many days), with no explanation.
5. NOTE NEW QUESTIONS: after reading the form, add every question that is not specific to this company (contact details, links, location, start date, sponsorship, relocation, in-office, timeline and similar) to the answer bank under a fitting key, with the user's answer once given. Leave company-specific questions (why this company, interviewed with us before, the company's own policies or agreements) and optional demographic questions out of the bank.
6. If a needed fact is missing, ask for all missing facts in one short list. Offer to save new facts to the answer bank.
7. Show the user the full list, field by field, of what you will enter, and wait for a clear yes.
8. Fill the fields. Do not press Submit, Apply, Send or any final button. Tell the user the form is ready for them to check and submit.
9. When the user says they submitted it, update the role with an "update" pinned to its version: applied "Applied", appliedOn today, appliedAt now (ISO), and the company's own posting as `apply` if it changed.

## Draft or update the answer bank

When asked to draft answers, read the master resume and write first drafts for years, project, challenge and cover, plus leaving only from what the user has said about why they are looking. Never invent facts such as salary, authorization, sponsorship, notice or phone: ask the user. Show the drafts, then save what the user approves with a "set" on `data/users/me/answers` that keeps all existing values.
