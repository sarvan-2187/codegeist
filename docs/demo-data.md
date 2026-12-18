# Demo data to seed your dev site

The demo only works if Confluence has docs that Jira work has made outdated. Create this exact setup (about 20 minutes).

## 1. Jira project

Create a Scrum or Kanban project with key `DEMO`. Add these issues and move all of them to **Done**.

| Summary | Description |
|---|---|
| Increase session timeout from 15 to 60 minutes | Users were logged out too often. Session timeout is now 60 minutes. |
| Replace SMS OTP with authenticator app for 2FA | SMS one-time passwords are removed. 2FA now uses an authenticator app (TOTP). |
| Move deploys from Jenkins to GitHub Actions | Jenkins is retired. All deploys run through GitHub Actions workflows. |
| Rename "Workspaces" to "Teams" in the UI | The Workspaces menu is now called Teams. |
| Fix typo on pricing page | Small typo fix. No behaviour change. |

The last one is a control: the agent should ignore it.

## 2. Confluence space

Create a space called `Engineering` (key `ENG`) with these pages.

**User Login Guide**
> Your session expires after 15 minutes of inactivity. To turn on two-factor authentication, go to Settings and enter your phone number to receive an SMS code.

**Deployment Runbook**
> To deploy, open Jenkins, select the `prod-deploy` job and click Build Now. Wait for the green check.

**Getting Started**
> After signing in, open the Workspaces menu to create your first workspace.

**Office Wi-Fi**
> The guest network password is on the whiteboard near reception.

The Office Wi-Fi page is a control: the agent should not flag it.

## 3. Demo prompts

1. "Which docs are out of date after last week's work in project DEMO?"
2. Open the User Login Guide and ask "Check this page against recently closed Jira issues".
3. "Post the drift report as a comment on the Deployment Runbook."
