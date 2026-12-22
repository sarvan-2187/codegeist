<p align="center">
  <img src="docs/assets/banner.png" alt="Doc Drift. Finds the docs your last release made wrong. And writes the fix." width="100%">
</p>

<p align="center">
  A Rovo agent for Confluence and Jira. It compares the work your team just finished with the docs that describe it, points to the sentences that are now wrong, and fixes them when you say so.
</p>

<p align="center">
  <a href="#case-study">Case study</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#what-you-can-ask">What you can ask</a> ·
  <a href="#setup">Setup</a> ·
  <a href="#connect-bitbucket">Bitbucket</a> ·
  <a href="#check-every-week">Weekly check</a> ·
  <a href="#troubleshooting">Troubleshooting</a>
</p>

<p align="center">
  <img src="docs/images/doc-drift-demo.gif" alt="Doc Drift demo: a Jira ticket changes the session timeout to 60 minutes, Doc Drift finds the Confluence guide that still says 15, suggests the fix, and posts the report as a comment after confirmation" width="100%">
</p>

Built with Atlassian Forge for **Atlassian Codegeist 2026**, Apps for Software Teams.

## The problem

Teams change their product every week and record each change in Jira. The Confluence pages that describe the old behaviour stay as they were. Nobody notices until someone follows one.

The two halves of the answer already exist. Jira knows what changed. Confluence knows what the docs say. Doc Drift compares them.

## Case study

**One week of work, five pages made wrong.** This example uses the sample team and data in [`docs/seed-demo.js`](docs/seed-demo.js), so you can load it and try it yourself.

### What the team shipped

The team closed seven Jira issues. Six changed something a page describes. The seventh fixed a typo.

| Change in Jira | Page that is now wrong | What the page still says |
|---|---|---|
| Session timeout goes from 15 to 60 minutes | User Login Guide | "Your session expires after 15 minutes of inactivity." |
| Authenticator app replaces SMS codes | User Login Guide, Getting Started | "Type the six-digit code we send you by SMS." |
| Deploys move from Jenkins to GitHub Actions | Deployment Runbook, Incident Response Handbook | "Open Jenkins, select the prod-deploy job and click Build Now." |
| "Workspaces" is renamed "Teams" | Getting Started | "...open the Workspaces menu to create your first workspace." |
| On-call alerts move from email to PagerDuty | Incident Response Handbook | "Reply to the alert email so others know you have it." |
| Backups are kept for 35 days, not 14 | Data Retention Policy | "Records deleted more than two weeks ago cannot be recovered." |

### Why searching for the old value is not enough

- **Some wrong sentences never repeat it.** "Walk away for a quarter of an hour" and "more than two weeks ago" are both outdated, and neither contains the old number.
- **Some correct sentences do.** The login guide also says an account is locked for 15 minutes after five wrong passwords. That is still true.
- **Some pages are meant to be old.** The 2025 release notes mention the old timeout, SMS codes, Jenkins and Workspaces, correctly, as history.

So Doc Drift reads the page and asks one question about each sentence: does this contradict something the team shipped? Being old is not drift.

### From closed ticket to corrected page

1. You ask: *"Which docs are out of date after last week's work in project DEMO?"*
2. Doc Drift quotes each outdated sentence, names the Jira issue behind it and suggests new wording.
3. You say: *"Fix the session timeout on this page."*
4. It replaces the outdated words and saves a new version of the page.

[`docs/demo-data.md`](docs/demo-data.md) lists everything it should find in this data, and everything it should leave alone.

## How it works

<p align="center">
  <img src="docs/assets/how-it-works.png" alt="You ask Rovo which docs are wrong. The agent reads recently resolved Jira issues and merged pull requests, searches Confluence for pages about each change, reads each page and writes a drift report. Only when you ask, it fixes the page, posts a comment or creates a ticket." width="100%">
</p>

Every finding has a confidence level:

| Confidence | Meaning |
|---|---|
| **High** | The page directly contradicts the change |
| **Medium** | The page is likely outdated |
| **Low** | Worth a human check |

**It sees only what you can see.** Every call runs as the current user. The reasoning runs on Rovo, so there are no separate model costs.

## What you can ask

| You say | What happens |
|---|---|
| "Which docs are out of date after last week's work in project DEMO?" | Checks recent changes against Confluence and reports what is wrong |
| "Check this page against recently closed Jira issues" | Checks only the page you have open |
| "Fix the outdated text on this page" | Replaces only the outdated words and saves a new page version |
| "Post the report as a comment" | Adds the report to the page |
| "Create a ticket for this page in DEMO" | Opens a Jira task with the report and a link to the page, unless one is already open |

If the outdated passage isn't on the page exactly once, a fix changes nothing. The previous version always stays in page history.

## Setup

You need a site with **Jira**, **Confluence** and **Rovo**, and an organization admin to approve the app. If you created the site, that is you.

### 1. Get a site with Rovo

Create a Forge demo site, or use a site you already have. Open Confluence and check that **Ask Rovo** is in the top bar. Sites from the free Cloud Developer Bundle may not include Rovo, and the agent can't load without it.

### 2. Install the Forge CLI

Forge CLI 16 needs Node.js 22.23.4 or later.

```bash
npm install -g @forge/cli@latest
forge login
```

`forge login` asks for your Atlassian email and an [API token](https://id.atlassian.com/manage-profile/security/api-tokens). Never commit the token.

### 3. Get the code

```bash
git clone https://github.com/sarvan-2187/codegeist.git
cd codegeist
npm install
forge register           # only for your own copy
```

`manifest.yml` holds the id of the original Doc Drift app. `forge register` replaces it with yours.

### 4. Deploy and install

```bash
forge lint
forge deploy
forge install            # choose Confluence and enter your site
forge install            # run again and choose Jira
```

After a change to the scopes in `manifest.yml`, run `forge deploy` and then `forge install --upgrade` for both products.

### 5. Load the sample data and try it

1. Create a Jira project with key `DEMO` and a Confluence space with key `ENG`.
2. Open any Confluence page, press F12, open **Console** and paste in all of [`docs/seed-demo.js`](docs/seed-demo.js).
3. Wait a minute for Confluence search to update.
4. Click **Ask Rovo**, choose **Doc Drift** and ask: "Which docs are out of date after last week's work in project DEMO?"

## Connect Bitbucket

Optional. With Bitbucket connected, Doc Drift also catches changes that are merged while their Jira issue is still open. It finds pull requests through their link to a Jira issue.

**You need:** admin access to Jira itself (project admin is not enough) and to a Bitbucket Cloud workspace.

### 1. Link the workspace to Jira

1. Create a free Bitbucket Cloud workspace and a small repository, if you don't have one.
2. In your Jira software project, open **Development** in the project navigation. If it is missing, turn on Development for the project first.
3. Go to **Connections**, select **Connect Bitbucket**, choose your workspace, then **Connect** and **Continue**.
4. When Bitbucket asks, select **Grant access**.

If the request stalls, open Jira **Settings > Jira apps > DVCS accounts** and select **Grant access** there. Atlassian's guide: [Connect Jira Cloud to Bitbucket](https://support.atlassian.com/jira-cloud-administration/docs/connect-jira-cloud-to-bitbucket/).

### 2. Merge a pull request for the sample issue

The sample data includes an open issue, "Raise API rate limit from 100 to 500 requests per minute", and an API Guide page that still says 100. Find the issue's key in Jira and use it in place of `DEMO-8` below. The key must be in capitals.

```bash
git checkout -b DEMO-8-rate-limit
echo "RATE_LIMIT_PER_MINUTE=500" > limits.env
git add limits.env
git commit -m "DEMO-8 Raise API rate limit to 500 requests per minute"
git push -u origin DEMO-8-rate-limit
```

In Bitbucket, open a pull request titled `DEMO-8 Raise API rate limit to 500 requests per minute` and merge it. Leave the Jira issue open.

### 3. Check the link, then ask

1. Open the issue in Jira. Its **Development** panel should show one merged pull request. Until it does, Doc Drift can't see it.
2. Ask: "Which docs did last week's merged pull requests in DEMO make wrong?"

It should report the API Guide and link the pull request. The issue is still open, so the pull request is the only way it could have known.

## Check every week

Optional. Atlassian Automation can run Doc Drift on a schedule and email you the report. There is no extra code to deploy.

1. In Jira, open your project's **Space settings > Automation**.
2. Select **Create flow**, then **Create from scratch**.
3. Choose the **Scheduled** trigger and set it to run every 7 days, for example Monday morning. Leave the JQL box empty.
4. Add the **Use agent** action (it may be listed as **Use Rovo agent**):
   - **Agent:** Doc Drift
   - **Prompt:** `Which docs are out of date after the last 7 days of work in project DEMO? List every finding with the page title, the outdated text, the Jira issue and the suggested text.`
   - **Let this agent take actions:** leave this off
   - **Identity:** an account that can view both the Jira project and the Confluence space
5. Add an email action, enter who should get it, and put this in the content:
   ```
   {{agentResponse}}
   ```
6. In **Flow details**, name it "Weekly doc check". Select **Enable**.

**Test it now:** set the schedule to run in the next few minutes, wait for the email, then change it back to weekly. If no email arrives, open the flow's audit log to see which step failed.

**It only reports.** An agent run by Automation [can't use this app's write actions](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/), so a weekly check never edits a page. Open Rovo when you want to apply a fix.

Atlassian's guides: [create a flow](https://support.atlassian.com/cloud-automation/docs/create-and-edit-jira-automation-rules/), [set up the agent action](https://support.atlassian.com/cloud-automation/docs/tips-to-configure-the-action-use-rovo-agent/).

## Project layout

| Path | What it is |
|---|---|
| `manifest.yml` | The Rovo agent, its 7 actions and the permissions they need |
| `prompts/doc-drift-agent.txt` | The agent's instructions |
| `src/actions/jira.js` | Finds recently resolved issues |
| `src/actions/pullrequests.js` | Finds merged pull requests through the Teamwork Graph |
| `src/actions/confluence.js` | Searches and reads pages, posts comments |
| `src/actions/fix.js` | Fixes pages and creates Jira tickets |
| `src/actions/edit.js` | Replaces one passage without disturbing the page's formatting |
| `src/actions/text.js` | Turns Jira and Confluence content into plain text |
| `docs/demo-data.md` | What the agent should and should not find in the sample data |
| `docs/seed-demo.js` | Loads the sample data |
| `test/` | Unit tests, run with `npm test` |

## Troubleshooting

| Problem | Fix |
|---|---|
| Doc Drift isn't in the Rovo agent list | Run `forge deploy`, then `forge install --upgrade`, and refresh the page |
| An action returns status 401 or 403 | Install the app on both Jira and Confluence, and approve the latest permissions with `forge install --upgrade` |
| No Jira changes found | Issues must be Done and resolved in the last 7 days. For older work, ask about "the last 30 days" |
| No merged pull requests found | Check that the issue's Development panel shows the pull request, and that the issue key is in capitals in the branch name or title |
| A page isn't found right after you create it | Wait a minute for Confluence search to update |
| A fix is refused | The passage isn't on the page exactly once, or it crosses a link or table cell. Ask for a shorter or longer quote |

## License

[MIT](LICENSE)
