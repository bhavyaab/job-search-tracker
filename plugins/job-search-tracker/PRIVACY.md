# Privacy: your data stays in your own Claude account

The Job search tracker plugin has no server of its own. Nothing about you is sent to the plugin's author or to anyone else, and nobody but you can see your tracker unless you share it.

## Where your information lives

Everything the tracker keeps is stored in **your own Claude account**:

- **Your tracker page** and its data (settings, roles, notes, applications, interviews, answers) are saved in the page's own storage in your account.
- **Your resume** is uploaded to that page in your account. It is read in your browser and by Claude in your account, and nowhere else.
- **The scheduled refresh** is a scheduled task in your account. It runs as you, with your Claude permissions.

Claude handles this information under your Claude account and its privacy settings, the same as your other chats and files. The plugin's author never receives it and cannot open your page, your data or your resume.

## What the plugin contacts, and what it sends

- **Job boards and the web, during a refresh:** Claude searches the web and public job board feeds (such as Greenhouse, Lever, Ashby and LinkedIn job pages) to find roles. These searches use the companies, job titles and locations you chose. Your resume, notes and application details are not sent.
- **When the page loads:** it downloads fonts from Google Fonts and two document-reading libraries (pdf.js and mammoth) from cdnjs. Only the libraries are downloaded; your resume is read in your browser and is not sent to these services.
- **Nothing else.** No analytics, tracking or usage reporting. The plugin does not apply to jobs or submit anything on your behalf.

## Your control

- The page is private to you unless you share it from Claude.
- To remove everything, delete the tracker page and the "Job search tracker refresh" scheduled task from your Claude account, then uninstall the plugin.
