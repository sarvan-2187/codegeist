# Doc Drift

A Rovo agent for Confluence and Jira that finds documentation made outdated by recently shipped work, and suggests exact fixes.

Built for **Atlassian Codegeist 2026** (Apps for Software Teams). Deadline: Dec 22, 2026, 12:00pm PST (Dec 23, 1:30 AM IST).

## How it works

```
User asks Rovo  ->  Doc Drift agent
                     1. get-recent-jira-changes   (Jira: issues resolved in last N days)
                     2. search-confluence-pages   (Confluence: pages matching each change)
                     3. get-confluence-page       (Confluence: read candidate page)
                     4. Rovo LLM compares and reports drift with confidence + suggested text
                     5. add-drift-comment         (only when the user asks)
```

The AI reasoning runs on Rovo, so there are no Forge LLM costs. All API calls run as the current user (`asUser`), so the agent only sees what that user can see.

## Project layout

| Path | What it is |
|---|---|
| `manifest.yml` | Declares the Rovo agent, 4 actions, functions and scopes |
| `prompts/doc-drift-agent.txt` | The agent's instructions (edit this to tune behaviour) |
| `src/actions/jira.js` | Jira search for recently resolved issues |
| `src/actions/confluence.js` | Confluence search, page read, and comment post |
| `src/actions/text.js` | Converts Jira ADF and Confluence XHTML to plain text |
| `docs/demo-data.md` | Exact Jira issues and Confluence pages to seed for the demo |
| `test/` | Unit tests for the text helpers (`npm test`) |

## Setup (do this in order)

### 1. Atlassian dev site with Rovo

1. Go to http://go.atlassian.com/cloud-dev and create a free developer site with **Jira** and **Confluence**.
2. Confirm Rovo is on: you should see **Ask Rovo** in the top bar of Confluence. If not, check Admin > Rovo settings. Without Rovo the agent cannot load.

### 2. Forge CLI and login

```bash
npm install -g @forge/cli@latest
forge login
```

`forge login` asks for your Atlassian email and an API token. Create the token at https://id.atlassian.com/manage-profile/security/api-tokens. Never commit it.

### 3. Register the app (gives it a real app id)

```bash
cd codegeist
npm install
forge register
```

This replaces the placeholder `app.id` in `manifest.yml`. Commit that change.

### 4. Lint, deploy, install

```bash
forge lint
forge deploy
forge install            # pick Confluence, enter your-site.atlassian.net
forge install            # run again, pick Jira, same site
```

After any scope change in `manifest.yml`, run `forge deploy` then `forge install --upgrade`.

### 5. Seed demo data and test

1. Follow `docs/demo-data.md` to create the `DEMO` Jira project and `ENG` Confluence space.
2. In Confluence, click **Ask Rovo**, open the agent picker, choose **Doc Drift**.
3. Ask: "Which docs are out of date after last week's work in project DEMO?"
4. Watch logs while testing: `forge logs` or live with `forge tunnel`.

## Troubleshooting

| Problem | Fix |
|---|---|
| Agent not in Rovo picker | `forge deploy` then `forge install --upgrade`, refresh the page |
| Action returns status 401/403 | Scope missing or app not installed on that product. Check `permissions.scopes`, redeploy, upgrade install |
| Jira search returns nothing | Issues must be in a Done status and resolved within the lookback window |
| `forge lint` runtime error | Change `app.runtime.name` to the value lint suggests |

## Submission checklist (Devpost)

- [ ] Installation link: `forge install` link from the Developer Console (Distribution > Sharing)
- [ ] Demo video under 5 minutes, public on YouTube
- [ ] Category: Apps for Software Teams. Bonus: Best Rovo agent
- [ ] Explain the Forge/Atlassian integration (Rovo agent + Jira + Confluence)
- [ ] Testing instructions for judges (link to `docs/demo-data.md`)
