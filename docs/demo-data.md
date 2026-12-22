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

## 3. Bitbucket and the Teamwork Graph

The app reads Bitbucket pull requests through the Teamwork Graph, using the link between a pull request and a Jira issue. It does not hold Bitbucket scopes, because a Forge app installed on a Jira and Confluence site cannot.

1. Create a free Bitbucket Cloud workspace and a small repository.
2. In Jira, connect that Bitbucket workspace (Jira settings > Apps > DVCS accounts, or the Development panel on any issue).
3. In project `DEMO`, create one more issue and leave it **In Progress**: "Raise API rate limit from 100 to 500 requests per minute".
4. In the repository, make a branch whose name starts with that issue key, for example `DEMO-6-rate-limit`. Change any file, open a pull request titled `DEMO-6 Raise API rate limit to 500 requests per minute`, and merge it.
5. In Confluence space `ENG`, add a page **API Guide**:
   > Each API key can make 100 requests per minute.
6. Open the Jira issue and check that its Development panel shows the merged pull request. Until it does, the agent cannot see it either.

This issue stays open on purpose. The agent can only catch the API Guide through the merged pull request, so it proves the Bitbucket part works.

The app needs an organization admin to install it, because of the Teamwork Graph scopes. If you created the dev site, that is you.

## 4. Demo prompts

1. "Which docs are out of date after last week's work in project DEMO?"
2. Open the User Login Guide and ask "Check this page against recently closed Jira issues".
3. "Post the drift report as a comment on the Deployment Runbook."
4. "Which docs did last week's merged pull requests in DEMO make wrong?"
