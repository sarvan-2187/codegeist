<p align="center">
  <img src="docs/assets/banner.png" alt="Doc Drift finds the docs your last release made wrong, and writes the fix. The picture shows a login guide where the outdated 15 minutes is replaced with 60 minutes." width="100%">
</p>

<p align="center">
  Doc Drift is a Rovo agent for Confluence and Jira. It compares the work your team has just finished with the pages that describe it, shows you which sentences are no longer true, and corrects them once you agree.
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
  <img src="docs/images/doc-drift-demo.gif" alt="Doc Drift demo: someone asks which docs are out of date, Doc Drift checks Jira, pull requests and Confluence pages, quotes the outdated sentence and suggests new wording, and after confirmation the login guide changes from 15 to 60 minutes" width="100%">
</p>

Doc Drift is built on Atlassian Forge and was made for Atlassian Codegeist 2026, in the Apps for Software Teams category.

## The problem

Software teams change their product every week, and they usually record each change in Jira. The Confluence pages that explain how the product works are much easier to forget, so they carry on describing the old behaviour until somebody follows the instructions and finds that they no longer work.

Research on open source projects suggests that this is very common. A study published in 2024 looked through the history of 800 popular GitHub projects and found that 82.3% of them had outdated references to code in their documentation at some point. Such mistakes can also go unnoticed for a long time, because the references that were still outdated when the researchers checked had been that way for 4.7 years on average ([source 1](#sources)). The study covered README files and wikis on GitHub rather than Confluence, but it describes the same kind of problem, where something changed and the page about it did not.

It matters because people depend on these pages to do their work. When Atlassian surveyed 3,500 developers and managers in 2025, developers named finding information, including docs, as one of their top time-wasters ([source 2](#sources)). An outdated page adds to that problem, since the reader finds an answer and only later discovers that it is wrong.

What makes this frustrating is that the team already has everything it needs to notice. Jira holds a record of what changed, and Confluence holds a description of how things are supposed to work. Doc Drift reads both and tells you where they disagree.

## Case study

To show what this looks like in practice, the repository includes a sample team with its own Jira project and Confluence space. You can load the same data from [`docs/seed-demo.js`](docs/seed-demo.js) and follow along on your own site.

### A normal week of work

During the week, the team closed seven Jira issues. One of them only fixed a typo on the pricing page, but each of the other six changed something that a Confluence page explains. By the end of the week, five pages contained instructions that were no longer correct, and nothing in Confluence showed it.

| Change in Jira | Page that is now wrong | What the page still says |
|---|---|---|
| Session timeout goes from 15 to 60 minutes | User Login Guide | "Your session expires after 15 minutes of inactivity." |
| Authenticator app replaces SMS codes | User Login Guide, Getting Started | "Type the six-digit code we send you by SMS." |
| Deploys move from Jenkins to GitHub Actions | Deployment Runbook, Incident Response Handbook | "Open Jenkins, select the prod-deploy job and click Build Now." |
| "Workspaces" is renamed "Teams" | Getting Started | "...open the Workspaces menu to create your first workspace." |
| On-call alerts move from email to PagerDuty | Incident Response Handbook | "Reply to the alert email so others know you have it." |
| Backups are kept for 35 days, not 14 | Data Retention Policy | "Records deleted more than two weeks ago cannot be recovered." |

### Why a simple search would miss it

The obvious way to find these pages is to search for the old value, but that only goes so far. The login guide warns people using a shared computer that they will be signed out if they walk away "for a quarter of an hour", which is just as outdated as the sentence that says "15 minutes" and would never appear in a search for that number.

Searching also finds sentences that are perfectly fine. The same guide says that an account is locked for 15 minutes after five wrong passwords, and that rule has not changed. The 2025 release notes mention the old timeout, SMS codes and Jenkins as well, but they are a record of what was true at the time and should stay as they are.

For this reason, Doc Drift reads the page itself and checks whether each statement contradicts something the team has shipped. A page is not reported simply because it is old.

### From a closed ticket to a corrected page

Someone on the team opens Rovo and asks, *"Which docs are out of date after last week's work in project DEMO?"* Doc Drift goes through the closed issues, reads the pages related to them, and replies with a report that quotes each outdated sentence, names the Jira issue that changed it and suggests new wording.

They then open the login guide and ask Doc Drift to fix the session timeout. Once they confirm the new wording, it replaces the outdated words and saves the page as a new version, so the previous text is still there if they ever need it.

If you load the sample data yourself, [`docs/demo-data.md`](docs/demo-data.md) explains what Doc Drift should find on each page and what it should leave alone.

## How it works

<p align="center">
  <img src="docs/assets/how-it-works.png" alt="You ask Rovo which docs are wrong. The agent reads recently resolved Jira issues and merged pull requests, searches Confluence for pages about each change, reads each page and writes a drift report. Only when you ask, it fixes the page, posts a comment or creates a ticket." width="100%">
</p>

When you ask a question, Doc Drift first collects the Jira issues that were resolved recently, along with any merged pull requests linked to them. It then searches Confluence for pages about those changes and reads each one in full before writing its report. It will only edit a page, post a comment or create a ticket when you ask it to.

Each finding in the report comes with a confidence level, so you know which ones to look at first:

| Confidence | Meaning |
|---|---|
| **High** | The page directly contradicts something that was shipped |
| **Medium** | The page is probably outdated, but the wording leaves some doubt |
| **Low** | Someone who knows the subject should take a look |

Doc Drift works with the permissions of the person using it, so it can only read and edit what that person already has access to. The reasoning is done by Rovo, which means there is no separate AI model to pay for.

## What you can ask

You talk to Doc Drift in plain language, so the exact wording is up to you. These are the requests it is designed for:

| You say | What happens |
|---|---|
| "Which docs are out of date after last week's work in project DEMO?" | It compares recent changes with your Confluence pages and reports what is no longer true |
| "Check this page against recently closed Jira issues" | It checks only the page you have open |
| "Fix the outdated text on this page" | It replaces the outdated words and saves a new version of the page |
| "Post the report as a comment" | It adds the report as a comment on the page |
| "Create a ticket for this page in DEMO" | It creates a Jira task with the report and a link to the page, unless one is already open |

Before it edits anything, Doc Drift checks that the outdated passage appears exactly once on the page. If it cannot be sure which text you mean, it leaves the page unchanged and tells you why.

## Setup

To run Doc Drift, you need an Atlassian site that has Jira, Confluence and Rovo. An organization admin has to approve the installation, and if you created the site yourself, that is you.

### Quick install

If your site already has Rovo and you are an admin, you can skip the command line:

**[Install Doc Drift](https://developer.atlassian.com/console/install/5d675111-6413-4f6d-b869-6b8849c825dc?signature=AYABeBf%2FWcY1M5JU5Bon0PIzGrsAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB8NK0S%2Bq3Qv1NV4%2F%2BbeMzRwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDO1gJ5uYYK8N4QTcpQIBEIA7niZVYmGfKPBlYTE11EwCQiEYPeiJ8zlcl%2Bh1Fr3coRsg2OtVQTaHwBLW8%2BIptoY5l%2BSN1ugd%2FRuBMO8AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEk1w8yiInQ8BiCmd9JsLsOAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMDMWykvvomRcLmsBZAgEQgDtsUMj%2FRk98OBpZDgr%2Bvip06LuPTBNxaTPoozUVxTj6bJXW9KhCL0pxb974LvY9EJZtQaINYoEAk6%2Bw2wAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAdIKpsph4kFyQzM3kDjZSIgAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyozsG3uY1t%2FWFhtLcCARCAOzu%2Bj4Sn6q%2BbBUiuaFyG%2BerivLMYDgwUFI%2BH6snE4N%2FUgxu%2B9nLP6L62mliDP3%2BEnXszjwOQHlROCHGDAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJkc50Mo0Mnptpwq6zuyRB7%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKwqotbimGqmkroPFT3%2FXeN1ttE%2BrGTM8yFPTH5MNr5nD%2FGbI2xmTlVFekzpuqpYUp1CYimqLrsF7nrPTVNouhwJr0%3D&product=confluence&product=jira)**

Choose your site, approve the permissions, and connect the app to both Confluence and Jira. Without Jira, Doc Drift cannot see what your team has changed. You can then go straight to [loading the sample data](#5-load-the-sample-data-and-try-it).

The steps below are for running your own copy from the code.

### 1. Get a site with Rovo

You can create a Forge demo site or use a site you already have. To check that Rovo is available, open Confluence and look for **Ask Rovo** in the top bar. Sites from the free Cloud Developer Bundle may not include Rovo, and the agent cannot run without it.

### 2. Install the Forge CLI

Make sure you have Node.js 22.23.4 or later, because version 16 of the Forge CLI needs it.

```bash
npm install -g @forge/cli@latest
forge login
```

`forge login` asks for your Atlassian email and an [API token](https://id.atlassian.com/manage-profile/security/api-tokens). Keep the token private and never commit it.

### 3. Get the code

```bash
git clone https://github.com/sarvan-2187/codegeist.git
cd codegeist
npm install
forge register           # only for your own copy
```

`manifest.yml` holds the id of the original Doc Drift app. If you are setting up your own copy, `forge register` replaces it with yours.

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

This step is optional. Code is often merged while its Jira issue is still open, and Doc Drift can catch those changes too if Bitbucket is connected to your Jira site. It finds each pull request through its link to a Jira issue.

You need to be an admin of both Jira and the Bitbucket workspace to connect them. Being an admin of a single Jira project is not enough.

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

Doc Drift should report the API Guide and link to the pull request. Because the Jira issue is still open, the pull request is the only place it could have learned about the change.

## Check every week

This step is also optional. If you would rather not have to remember to ask, Atlassian Automation can run Doc Drift every week and email you the report. It uses the app you have already installed, so there is nothing more to deploy.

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

To test it without waiting a week, set the schedule to run in the next few minutes and check that the email arrives, then change it back to weekly. If nothing arrives, the flow's audit log shows which step failed.

The weekly check only sends you a report. Agents that are run by Automation [cannot use this app's write actions](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/), so your pages stay as they are until you open Rovo and ask for a fix.

For more detail, see Atlassian's guides on how to [create a flow](https://support.atlassian.com/cloud-automation/docs/create-and-edit-jira-automation-rules/) and [set up the agent action](https://support.atlassian.com/cloud-automation/docs/tips-to-configure-the-action-use-rovo-agent/).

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

## Sources

The figures in this README come from the original publications listed here.

1. Tan, W.S., Wagner, M. and Treude, C. (2024). [Detecting outdated code element references in software repository documentation](https://doi.org/10.1007/s10664-023-10397-6). *Empirical Software Engineering*, 29, 5. The 82.3% figure is 658 of 800 projects, and 4.7 years is the average for the study's set of the most popular GitHub projects.
2. Atlassian (2025). [Atlassian research: AI adoption is rising, but friction persists](https://www.atlassian.com/blog/developer/developer-experience-report-2025). Published 9 July 2025. The answers are self-reported.

## License

Doc Drift is available under the [MIT License](LICENSE).
