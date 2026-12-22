<p align="center">
  <img src="docs/assets/banner.svg" alt="Doc Drift. Finds the docs your last release made wrong, and writes the fix." width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Atlassian-Forge-0E8C86?style=for-the-badge&labelColor=0B3440" alt="Atlassian Forge">
  <img src="https://img.shields.io/badge/Rovo-Agent-FF5B3A?style=for-the-badge&labelColor=0B3440" alt="Rovo agent">
  <img src="https://img.shields.io/badge/Codegeist-2026-FFC23D?style=for-the-badge&labelColor=0B3440" alt="Codegeist 2026">
  <img src="https://img.shields.io/badge/Node.js-22-0E8C86?style=for-the-badge&labelColor=0B3440" alt="Node.js 22">
</p>

<p align="center">
  A Rovo agent for Confluence and Jira that finds documentation made outdated by recently shipped work, and suggests exact fixes.<br>
  Built for <b>Atlassian Codegeist 2026</b> (Apps for Software Teams).
</p>

<p align="center">
  <a href="#in-simple-words">In simple words</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#project-layout">Project layout</a> ·
  <a href="#setup">Setup</a> ·
  <a href="#troubleshooting">Troubleshooting</a>
</p>

<p align="center">
  <img src="docs/images/doc-drift-demo.gif" alt="Doc Drift demo: a Jira ticket changes the session timeout to 60 minutes, Doc Drift finds the Confluence guide that still says 15, suggests the fix, and posts the report as a comment after confirmation" width="100%">
</p>

## In simple words

Teams change things in their product every week (tracked as Jira tickets), but the docs in Confluence don't get updated. So the docs slowly start lying.

Doc Drift is an AI helper that lives inside Confluence. You ask it "which docs are outdated?" and it:

1. Looks at the Jira tickets that were finished and the Bitbucket pull requests that were merged recently
2. Searches Confluence for pages about those topics
3. Reads those pages and spots sentences that are now wrong
4. Tells you what's wrong, which ticket or pull request changed it, and what to write instead
5. If you say yes, fixes the page, leaves the report as a comment, or opens a Jira ticket for it

> [!TIP]
> **Example:** A ticket says "session timeout changed from 15 to 60 minutes". The Login Guide page still says "15 minutes". Doc Drift catches it and suggests the fix.

## Words you'll see

| Word | Meaning |
|---|---|
| **Forge** | Atlassian's platform for building apps that run inside Jira and Confluence. Atlassian hosts it, you just write JavaScript. |
| **Rovo** | The AI chat assistant built into Atlassian products ("Ask Rovo" button). |
| **Rovo agent** | Our own custom version of Rovo with its own instructions. This app *is* a Rovo agent. |
| **Action** | A JavaScript function the agent can call, like "fetch recent Jira tickets". |
| **manifest.yml** | The app's config file. Lists the agent, its actions and the permissions it needs. |

## How it works

<p align="center">
  <img src="docs/assets/how-it-works.svg" alt="You ask Rovo which docs are outdated. The agent gets recently resolved Jira issues and merged pull requests, searches Confluence for matching pages, reads each likely page and writes a drift report. It posts the report as a comment only if you ask." width="100%">
</p>

Teal steps only read. The coral step writes, and it runs only when you ask for it. You can choose what it does:

| You say | What happens |
|---|---|
| "Fix the outdated text on this page" | Replaces only the outdated words and saves a new page version. If the passage isn't on the page exactly once, nothing changes. The old version stays in page history. |
| "Post the report as a comment" | Adds the drift report as a comment on the page |
| "Create a ticket for this page in DEMO" | Opens a Jira task with the report and a link to the page, unless one is already open |

Every finding in the report gets a confidence level:

| Confidence | Meaning |
|---|---|
| 🔴 **High** | The page directly contradicts the change |
| 🟡 **Medium** | The page is likely outdated |
| 🔵 **Low** | Worth a human check |

The AI reasoning runs on Rovo, so there are no Forge LLM costs. All API calls run as the current user (`asUser`), so the agent only sees what that user can see.

## Project layout

| Path | What it is |
|---|---|
| `manifest.yml` | Declares the Rovo agent, 7 actions, functions and scopes |
| `prompts/doc-drift-agent.txt` | The agent's instructions (edit this to tune behaviour) |
| `src/actions/jira.js` | Jira search for recently resolved issues |
| `src/actions/pullrequests.js` | Merged pull requests linked to Jira issues, read from the Teamwork Graph |
| `src/actions/confluence.js` | Confluence search, page read, and comment post |
| `src/actions/fix.js` | Page fixes and Jira tickets for outdated pages |
| `src/actions/edit.js` | Replaces one passage in a page without disturbing its formatting |
| `src/actions/text.js` | Converts Jira ADF and Confluence XHTML to plain text |
| `docs/demo-data.md` | How to set up the demo, and what the agent should and should not find |
| `docs/seed-demo.js` | Browser console script that loads the demo pages and issues |
| `docs/assets/` | Logo and README banner |
| `docs/images/` | Demo GIF |
| `test/` | Unit tests for the actions and the demo data (`npm test`) |

## Setup

### 1. Atlassian dev site with Rovo

1. Go to http://go.atlassian.com/cloud-dev and create a free developer site with **Jira** and **Confluence**.
2. Confirm Rovo is on: you should see **Ask Rovo** in the top bar of Confluence. If not, check Admin > Rovo settings. Without Rovo the agent cannot load.

### 2. Forge CLI and login

```bash
npm install -g @forge/cli@latest
forge login
```

`forge login` asks for your Atlassian email and an API token. Create the token at https://id.atlassian.com/manage-profile/security/api-tokens.

> [!WARNING]
> Never commit your API token.

### 3. Install dependencies and register the app

```bash
cd codegeist
npm install
forge register           # only for your own copy
```

`manifest.yml` already holds the id of the registered Doc Drift app. Run `forge register` only if you are setting up your own copy under a different Atlassian account; it replaces `app.id` with yours.

### 4. Lint, deploy, install

```bash
forge lint
forge deploy
forge install            # pick Confluence, enter your-site.atlassian.net
forge install            # run again, pick Jira, same site
```

> [!NOTE]
> The Teamwork Graph scopes mean an organization admin has to install the app. If you created the dev site, that is you.

After any scope change in `manifest.yml`, run `forge deploy` then `forge install --upgrade`.

### 5. Seed demo data and test

1. Follow `docs/demo-data.md` to create the `DEMO` Jira project and `ENG` Confluence space, and connect Bitbucket.
2. In Confluence, click **Ask Rovo**, open the agent picker, choose **Doc Drift**.
3. Ask: "Which docs are out of date after last week's work in project DEMO?"
4. Watch logs while testing: `forge logs` or live with `forge tunnel`.

### 6. Check every week (optional)

Atlassian Automation can run the agent on a schedule, with no extra code:

1. In Jira, open the project's **Automation** settings and create a rule with a **Scheduled** trigger, once a week.
2. Add the **Use agent** action, pick **Doc Drift** and enter: "Which docs are out of date after last week's work in project DEMO?"
3. Add a **Send email** action and put `{{agentResponse}}` in the body.

Agents run by a rule can't use this app's write actions, so a weekly check only reports. See [Rovo action docs](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/).

## Troubleshooting

| Problem | Fix |
|---|---|
| Agent not in Rovo picker | `forge deploy` then `forge install --upgrade`, refresh the page |
| Action returns status 401/403 | Scope missing or app not installed on that product. Check `permissions.scopes`, redeploy, upgrade install |
| Jira search returns nothing | Issues must be in a Done status and resolved within the lookback window |
| No merged pull requests found | Check that Bitbucket is connected to Jira and that the issue key is in the branch name or pull request title |
| `forge lint` runtime error | Change `app.runtime.name` to the value lint suggests |
