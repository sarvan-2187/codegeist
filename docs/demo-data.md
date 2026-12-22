# Demo data to seed your dev site

The demo only works if Confluence has docs that Jira work has made outdated. The pages here are full-length, and the outdated parts are buried in tables, code blocks and FAQs, so the agent has to read them properly.

## 1. Create the containers

1. A Jira Scrum or Kanban project with key `DEMO`.
2. A Confluence space called `Engineering` with key `ENG`.

## 2. Load the data

1. Open any Confluence page on the site while signed in.
2. Press F12 and open **Console**. If the browser blocks pasting, type `allow pasting` first.
3. Paste all of [`seed-demo.js`](seed-demo.js), press Enter and accept the prompt.
4. Wait a minute for Confluence search to catch up.

It writes 8 pages and any of the 8 issues that are missing. It moves the issues it creates to **Done**, except the API rate limit one, which stays open for the Bitbucket demo. Running it again keeps existing issues and gives each page a new version, so the old text stays in page history.

### What the agent should find

| Page | Outdated parts | Changed by |
|---|---|---|
| User Login Guide | Session expires after 15 minutes; "a quarter of an hour" under shared computers; the Idle sign-out table row | Session timeout is 60 minutes |
| User Login Guide | Phone number and SMS setup steps; the "code never arrived" FAQ | 2FA uses an authenticator app |
| Deployment Runbook | Jenkins account; Build Now; the `jenkins-cli` code block; Rebuild to roll back; restarting the Jenkins agent | Deploys run on GitHub Actions |
| Getting Started | The Workspaces menu and the Workspaces switcher | Workspaces is now Teams |
| Getting Started | Text message during administrator setup | 2FA uses an authenticator app |
| Incident Response Handbook | Alerts to the oncall@ mailbox; replying to the alert email; checking the mailbox at handover | On-call alerts use PagerDuty |
| Incident Response Handbook | Rolling back from Jenkins | Deploys run on GitHub Actions |
| API Guide | 100 requests per minute, in the text and the table | Rate limit is 500. Found only through a merged pull request |
| Data Retention Policy | 14 days for nightly backups; "more than two weeks ago"; data fully gone after 14 days | Backups are kept for 35 days |

### What the agent should leave alone

| Where | Why it is a trap |
|---|---|
| User Login Guide, 15 minute lockout | Same number as the old timeout, but a different setting |
| Data Retention Policy, support attachments kept 14 days | Same number as the old backup period, but unchanged |
| API Guide, 100 results per page | Same number as the old rate limit, but unchanged |
| Release Notes 2025 | Mentions several old values, but as dated history |
| Office Wi-Fi | Guest devices drop after 15 minutes, which has nothing to do with the product |
| "Fix typo on pricing page" issue | Changes nothing a doc describes |

## 3. Bitbucket

Follow [Connect Bitbucket](../README.md#connect-bitbucket) in the README. The API rate limit issue stays open on purpose. Doc Drift can only catch the API Guide through the merged pull request, so finding it proves the Bitbucket part works.

If you ran an older `seed-demo.js`, run the current one again to add the issue and the page.

## 4. Demo prompts

1. "Which docs are out of date after last week's work in project DEMO?"
2. Open the User Login Guide and ask "Check this page against recently closed Jira issues".
3. "Post the drift report as a comment on the Deployment Runbook."
4. On the User Login Guide, after the check: "Fix the outdated text on this page". Confirm, then reload the page. Run `seed-demo.js` again to put the outdated text back.
5. "Create a ticket for the Deployment Runbook in DEMO."
6. "Which docs did last week's merged pull requests in DEMO make wrong?"
