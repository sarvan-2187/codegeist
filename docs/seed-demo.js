// Loads the Doc Drift demo data. Runs in the browser, so it needs no API token.
//
// 1. Create the Jira project DEMO and the Confluence space ENG (see demo-data.md).
// 2. Open any Confluence page on that site while signed in.
// 3. Press F12, open Console, paste this whole file and press Enter.
//
// Safe to run again: existing issues are kept and existing pages get a new version.

(async () => {
  const PROJECT = 'DEMO';
  const SPACE = 'ENG';

  const code = (text) =>
    `<ac:structured-macro ac:name="code"><ac:plain-text-body><![CDATA[${text}]]></ac:plain-text-body></ac:structured-macro>`;
  const table = ([head, ...rows]) => {
    const row = (cells, tag) => `<tr>${cells.map((c) => `<${tag}><p>${c}</p></${tag}>`).join('')}</tr>`;
    return `<table><tbody>${row(head, 'th')}${rows.map((r) => row(r, 'td')).join('')}</tbody></table>`;
  };

  const issues = [
    ['Increase session timeout from 15 to 60 minutes', 'Users were logged out too often. Session timeout is now 60 minutes.'],
    ['Replace SMS OTP with authenticator app for 2FA', 'SMS one-time passwords are removed. 2FA now uses an authenticator app (TOTP).'],
    ['Move deploys from Jenkins to GitHub Actions', 'Jenkins is retired. All deploys run through GitHub Actions workflows.'],
    ['Rename "Workspaces" to "Teams" in the UI', 'The Workspaces menu is now called Teams.'],
    ['Fix typo on pricing page', 'Small typo fix. No behaviour change.'],
    ['Send on-call alerts through PagerDuty instead of email', 'The oncall@ mailbox is switched off. Production alerts now page the on-call engineer in PagerDuty, and alerts are acknowledged there.'],
    ['Extend database backup retention from 14 to 35 days', 'Nightly database backups are now kept for 35 days. Nothing else in the retention schedule changes.'],
    // Left open: the agent should learn about this one from a merged pull request.
    ['Raise API rate limit from 100 to 500 requests per minute', 'Each API key can now make 500 requests per minute. Nothing else about the limits changes.', 'open'],
  ];

  const pages = {
    'User Login Guide': `
<p>This guide covers signing in, staying signed in and protecting your account. It is written for everyone who uses the product. Administrators should also read the section on managing other people's accounts.</p>
<h2>Signing in</h2>
<p>Go to the sign-in page and enter your work email address. If your company uses single sign-on, you are sent to your identity provider and come back signed in. Otherwise, enter your password and select Continue.</p>
<p>Passwords must be at least 12 characters long. We check new passwords against a list of known leaked passwords and reject any match. We do not force you to change your password on a schedule.</p>
<h2>Failed attempts and lockouts</h2>
<p>After five wrong passwords in a row, the account is locked for 15 minutes. The lock clears by itself. An administrator can clear it sooner from the People page. Locking applies to the account, not the device, so switching browsers does not help.</p>
<h2>How long you stay signed in</h2>
<p>Your session expires after 15 minutes of inactivity. Moving the mouse does not count as activity. Opening a page, saving a change or running a search does. You see a warning one minute before you are signed out, and unsaved form entries are kept as a draft on the same device.</p>
<p>Closing the browser tab does not end the session. To end it straight away, open your profile menu and select Sign out.</p>
<h2>Two-factor authentication</h2>
<p>Two-factor authentication adds a second check after your password. It is optional for members and required for administrators.</p>
<ol><li><p>Open Settings and select Security.</p></li><li><p>Select Turn on two-factor authentication.</p></li><li><p>Enter your phone number, including the country code.</p></li><li><p>Type the six-digit code we send you by SMS.</p></li><li><p>Save the ten recovery codes somewhere safe. Each one works once.</p></li></ol>
<h2>Using a shared computer</h2>
<p>Always sign out when you finish. If you forget, the next person can use your account until the session ends. Walk away for a quarter of an hour and you will be signed out automatically, but do not rely on it.</p>
<h2>Settings at a glance</h2>
${table([
  ['Setting', 'Value', 'Who can change it'],
  ['Minimum password length', '12 characters', 'Nobody'],
  ['Wrong passwords before lockout', '5', 'Administrators'],
  ['Lockout length', '15 minutes', 'Nobody'],
  ['Idle sign-out', '15 minutes', 'Nobody'],
  ['Password reset link', 'Valid for 24 hours', 'Nobody'],
  ['Recovery codes', '10 per account', 'Account owner'],
])}
<h2>Resetting your password</h2>
<p>Select Forgot password on the sign-in page. We email you a link that works for 24 hours and can be used once. Resetting your password signs you out on every device. If the email does not arrive within a few minutes, check your spam folder, then ask an administrator to confirm which address is on your account.</p>
<h2>Managing other people's accounts</h2>
<p>Administrators can see when each person last signed in, clear a lockout and turn off an account. They cannot see passwords or recovery codes. Turning off an account ends its sessions at once and keeps the person's content.</p>
<h2>Common questions</h2>
<p><strong>My two-factor code never arrived. What should I do?</strong> Check that your phone has signal and that the number in Settings is right, then select Resend code. Mobile networks can take up to two minutes to deliver the message.</p>
<p><strong>Can I be signed in on two devices?</strong> Yes. Each device has its own session, and signing out on one does not affect the other.</p>
<p><strong>I lost my recovery codes.</strong> Sign in, open Security and create a new set. The old codes stop working immediately.</p>`,

    'Deployment Runbook': `
<p>Use this runbook to release the web application and the API to production. The release captain for the week owns every step. If anything looks wrong, stop and ask in the #releases channel before going further.</p>
<h2>When we deploy</h2>
<p>We deploy from Monday to Thursday, between 10:00 and 16:00. We avoid Fridays and the day before a public holiday. An urgent fix can go out at any time if the engineering lead agrees.</p>
<h2>What you need</h2>
${table([
  ['Access', 'Why', 'Where to ask'],
  ['Write access to the main repository', 'To tag the release', 'Engineering lead'],
  ['A Jenkins account in the deployers group', 'To start the deploy', 'Platform team'],
  ['Read access to the dashboards', 'To watch the release', 'Platform team'],
])}
<h2>Before you start</h2>
<ul><li><p>All checks on the main branch are green.</p></li><li><p>The change list has been posted in #releases.</p></li><li><p>Database migrations have been run on staging and timed.</p></li><li><p>Support knows about any change customers will notice.</p></li></ul>
<h2>Deploy</h2>
<p>Tag the release first. Use the date and a counter, for example 2026.12.1.</p>
${code('git tag 2026.12.1\ngit push origin 2026.12.1')}
<p>Open Jenkins, select the <code>prod-deploy</code> job and click Build Now. Enter the tag when asked. You can also start it from a terminal:</p>
${code('java -jar jenkins-cli.jar build prod-deploy -p TAG=2026.12.1 -s -v')}
<p>The deploy replaces servers one at a time and takes about 12 minutes. Wait for the green check. Do not start a second deploy while one is running.</p>
<h2>Check the release</h2>
<p>Watch the error rate and response time for 20 minutes. The error rate should stay under 1 percent and the median response time under 300 milliseconds. Then sign in with the test account, create a record and delete it.</p>
<h2>Roll back</h2>
<p>Roll back first and investigate afterwards. Find the last good build in the <code>prod-deploy</code> history and click Rebuild. This puts the previous tag back on every server in about 12 minutes. A rollback does not undo database migrations, so every migration must work with the previous version of the code.</p>
<h2>After the release</h2>
<p>Post the tag and a one-line summary in #releases. Close the release ticket. If you rolled back, open a follow-up ticket the same day with the error, the time it started and what you saw on the dashboards.</p>
<h2>Common problems</h2>
<p><strong>The deploy is stuck in the queue.</strong> The build agent is probably offline. Ask the platform team to restart the Jenkins agent, then start the job again.</p>
<p><strong>One server fails its health check.</strong> The deploy pauses on its own. Read that server's log. If the cause is not clear within ten minutes, roll back.</p>`,

    'Getting Started': `
<p>Welcome. This page takes you from your first sign-in to a working setup with your colleagues. It takes about 15 minutes.</p>
<h2>1. Accept your invitation</h2>
<p>Open the invitation email and select Join. The link works for seven days. Choose a password of at least 12 characters, or use your company sign-in if it is offered. If you are an administrator, you also set up two-factor authentication now, so have your phone nearby to receive the text message.</p>
<h2>2. Fill in your profile</h2>
<p>Add your name, a photo and your time zone. The time zone controls when you get the daily summary, so set it before you go further.</p>
<h2>3. Create your first workspace</h2>
<p>After signing in, open the Workspaces menu to create your first workspace. Give it a name people will recognise, such as Finance or Mobile App. You can rename it later without breaking links.</p>
<p>A workspace holds projects, files and members. Most companies create one for each department and keep short projects inside it.</p>
<h2>4. Invite people</h2>
<p>Open the workspace, select Members and enter email addresses separated by commas. Pick a role for each person:</p>
${table([
  ['Role', 'Can do'],
  ['Viewer', 'Read and comment'],
  ['Member', 'Everything a viewer can do, plus create and edit'],
  ['Administrator', 'Everything a member can do, plus manage people and billing'],
])}
<h2>5. Create a project</h2>
<p>Select New project and choose a template or start empty. Projects are visible to everyone in the workspace unless you mark them private.</p>
<h2>6. Set up notifications</h2>
<p>By default you get a daily summary at 09:00 and an email when someone mentions you. To change this, open Settings and select Notifications. Muting a project stops everything from it except direct mentions.</p>
<h2>Next steps</h2>
<ul><li><p>Read the User Login Guide to learn about sessions and account security.</p></li><li><p>Import existing work from a spreadsheet with Import on the project page.</p></li><li><p>Install the mobile app and sign in with the same account.</p></li></ul>
<h2>Getting help</h2>
<p>If you cannot find a colleague's project, check the switcher under Workspaces in the top bar. You may be looking in the wrong place. For anything else, write to the support desk and include a screenshot.</p>`,

    'Incident Response Handbook': `
<p>An incident is anything that stops customers using the product or puts their data at risk. This handbook explains who does what, from the first alert to the review.</p>
<h2>Severity</h2>
${table([
  ['Level', 'Meaning', 'First response'],
  ['SEV1', 'The product is down or data is at risk', '5 minutes, day or night'],
  ['SEV2', 'A main feature is broken for many customers', '30 minutes, day or night'],
  ['SEV3', 'A small feature is broken or slow', 'Next working day'],
])}
<h2>How you find out</h2>
<p>Monitoring sends every production alert to the oncall@ mailbox. The on-call engineer must have email notifications switched on, with sound, for the whole shift. Support can also report an incident in the #incidents channel.</p>
<h2>First five minutes</h2>
<ol><li><p>Reply to the alert email so others know you have it.</p></li><li><p>Open a thread in #incidents with the severity and what customers see.</p></li><li><p>For SEV1 and SEV2, name an incident lead. The lead coordinates and does not debug.</p></li><li><p>If a release went out in the last hour, roll it back before looking for the cause.</p></li></ol>
<h2>Rolling back</h2>
<p>The full steps are in the Deployment Runbook. In short, rebuild the last good version from Jenkins and watch the error rate for ten minutes.</p>
<h2>Keeping people informed</h2>
<p>Update the status page within 15 minutes of declaring a SEV1, then every 30 minutes until it is fixed. Say what is affected, what we are doing and when the next update comes. Do not guess at a cause in public.</p>
<h2>Handover</h2>
<p>On-call shifts last one week and change on Monday at 10:00. The person leaving writes a short note covering open problems, noisy alerts and anything unusual. The person starting confirms they can open the shared mailbox before the handover ends.</p>
<h2>Review</h2>
<p>Hold a review within five working days of every SEV1 and SEV2. Write down the timeline, what made it worse, what made it better and no more than five actions. Each action needs an owner and a date. We do not name individuals as causes.</p>`,

    'Data Retention Policy': `
<p>This policy says how long we keep each kind of data and what happens when that time is up. It applies to production systems. Test systems hold no customer data.</p>
<h2>Retention schedule</h2>
${table([
  ['Data', 'Kept for', 'Then'],
  ['Active customer records', 'As long as the account is open', 'Deleted 90 days after closing'],
  ['Nightly database backups', '14 days', 'Deleted automatically'],
  ['Support attachments', '14 days after the ticket closes', 'Deleted automatically'],
  ['Application logs', '30 days', 'Deleted automatically'],
  ['Audit logs', '1 year', 'Moved to cold storage'],
  ['Invoices', '7 years', 'Deleted after review'],
])}
<h2>Backups</h2>
<p>A full database backup runs every night at 02:00. Backups are encrypted and stored in a second region. The platform team restores one backup each month to prove that it works, and records how long the restore took.</p>
<h2>Recovering deleted records</h2>
<p>Customers sometimes delete something by mistake. Ask support to open a restore request with the account name, the record and the rough time it was deleted. A restore takes up to one working day.</p>
<p>Records deleted more than two weeks ago cannot be recovered, because no backup that old exists. Tell the customer this before opening a request.</p>
<h2>Deletion requests</h2>
<p>When a person asks us to delete their personal data, we remove it from production within 30 days. Copies in backups are not edited. They disappear when the backup expires, which means the data is fully gone 14 days after we remove it from production.</p>
<h2>Exceptions</h2>
<p>A legal hold overrides every period in this policy. Only the legal team can place or lift one. While a hold is active, automatic deletion is switched off for the accounts it names.</p>
<h2>Ownership</h2>
<p>The security lead owns this policy and reviews it every January. Send questions to the security channel.</p>`,

    'Release Notes 2025': `
<p>A record of what we shipped in 2025, newest first. Entries describe the product as it was on that date and are not updated afterwards.</p>
<h2>November 2025, version 3.4</h2>
<ul><li><p>Workspaces can now be archived and restored.</p></li><li><p>Search results load about twice as fast.</p></li><li><p>Fixed a bug that hid comments on archived projects.</p></li></ul>
<h2>August 2025, version 3.3</h2>
<ul><li><p>Added two-factor authentication by SMS for all accounts.</p></li><li><p>Administrators can see when each member last signed in.</p></li></ul>
<h2>May 2025, version 3.2</h2>
<ul><li><p>Reduced the session timeout from 30 to 15 minutes after a security review.</p></li><li><p>New daily summary email.</p></li></ul>
<h2>February 2025, version 3.1</h2>
<ul><li><p>Production deploys moved from manual scripts to Jenkins.</p></li><li><p>Database backups are now kept for 14 days, up from 7.</p></li></ul>`,

    'API Guide': `
<p>Use the API to read and update your data from your own tools. All requests go over HTTPS and all responses are JSON.</p>
<h2>Authentication</h2>
<p>Create an API key in Settings under Developer. Send it in the Authorization header. Keep keys out of source code, and delete any key you no longer use.</p>
${code('curl https://api.example.com/v1/projects -H "Authorization: Bearer YOUR_API_KEY"')}
<h2>Rate limits</h2>
<p>Each API key can make 100 requests per minute. Above that, the API answers with status 429 until the next minute starts.</p>
${table([
  ['Limit', 'Value'],
  ['Requests per key', '100 per minute'],
  ['Results per page', '100'],
  ['Upload size', '25 MB'],
])}
<h2>Paging</h2>
<p>Lists return up to 100 results at a time. If there are more, the response includes a cursor. Send it with the next request to get the next page.</p>
<h2>Errors</h2>
<p>Status 400 means the request is wrong, 401 means the key is missing or deleted, and 404 means the item does not exist or you cannot see it. Retry only after a 429 or a status of 500 or above.</p>`,

    'Office Wi-Fi': `
<p>There are two wireless networks in the office. Use the staff network for work devices and the guest network for everything else.</p>
<h2>Staff network</h2>
<p>Connect to Staff and sign in with your work email address and password. Laptops set up by IT connect without asking. If you change your password, forget the network and join again.</p>
<h2>Guest network</h2>
<p>Connect to Guest. The guest network password is on the whiteboard near reception and changes on the first Monday of each month. Guest devices are disconnected after 15 minutes without traffic and can reconnect straight away.</p>
<h2>Meeting rooms</h2>
<p>Each meeting room has a wired connection for video calls. Use it when the room is full, because wireless is slower with many people in one place.</p>
<h2>Problems</h2>
<p>If the signal is weak on the third floor, move away from the lift. If nothing works, restart your device, then ask at the IT desk between 09:00 and 17:00.</p>`,
  };

  const call = async (path, method = 'GET', body) => {
    const res = await fetch(path, {
      method,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Atlassian-Token': 'no-check' },
      body: body && JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`${method} ${path} failed with ${res.status}: ${text.slice(0, 300)}`);
    return text ? JSON.parse(text) : null;
  };

  const titles = Object.keys(pages);
  if (!confirm(`Load the Doc Drift demo into ${location.host}?\n\nIn space ${SPACE}, this replaces the text of these pages, or creates them:\n${titles.join('\n')}\n\nIn project ${PROJECT}, it adds any missing issues and moves all but one to Done.`)) {
    return console.log('Cancelled. Nothing was changed.');
  }

  const space = (await call(`/wiki/api/v2/spaces?keys=${SPACE}`)).results[0];
  if (!space) throw new Error(`Create the Confluence space ${SPACE} first.`);
  const { issueTypes } = await call(`/rest/api/3/issue/createmeta/${PROJECT}/issuetypes`);
  const type = issueTypes.find((t) => t.name === 'Task') || issueTypes.find((t) => !t.subtask);

  for (const [title, value] of Object.entries(pages)) {
    const query = `space-id=${space.id}&status=current&title=${encodeURIComponent(title)}`;
    const page = (await call(`/wiki/api/v2/pages?${query}`)).results[0];
    const content = { status: 'current', title, body: { representation: 'storage', value } };
    if (page) {
      await call(`/wiki/api/v2/pages/${page.id}`, 'PUT', { ...content, id: page.id, version: { number: page.version.number + 1 } });
    } else {
      await call('/wiki/api/v2/pages', 'POST', { ...content, spaceId: space.id });
    }
    console.log(`${page ? 'Updated' : 'Created'} page: ${title}`);
  }

  const found = await call('/rest/api/3/search/jql', 'POST', { jql: `project = ${PROJECT}`, fields: ['summary'], maxResults: 100 });
  const existing = new Set(found.issues.map((issue) => issue.fields.summary));
  for (const [summary, text, status] of issues) {
    if (existing.has(summary)) {
      console.log(`Kept issue: ${summary}`);
      continue;
    }
    const description = { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
    const issue = await call('/rest/api/3/issue', 'POST', {
      fields: { project: { key: PROJECT }, issuetype: { id: type.id }, summary, description },
    });
    if (status === 'open') {
      console.log(`Created issue ${issue.key} and left it open: ${summary}`);
      continue;
    }
    const { transitions } = await call(`/rest/api/3/issue/${issue.key}/transitions`);
    const done = transitions.find((t) => t.to.statusCategory.key === 'done');
    if (done) await call(`/rest/api/3/issue/${issue.key}/transitions`, 'POST', { transition: { id: done.id } });
    console.log(`Created issue ${issue.key}: ${summary}${done ? '' : ' (move it to Done by hand)'}`);
  }
  console.log('Demo data is ready. Wait a minute for Confluence search to catch up before asking Doc Drift.');
})();
