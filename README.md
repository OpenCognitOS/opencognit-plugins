<div align="center">

# OpenCognit Plugins

**Commands, task sources, notifications, side panels and themes for [OpenCognit](https://opencognit.com).**

The official plugins, the API reference and a template to build your own.
Plugins run in a sandbox and only get the permissions the user confirms.

[![License: MIT](https://img.shields.io/badge/license-MIT-d8b46a)](LICENSE)
[![API: alpha](https://img.shields.io/badge/API-alpha-d8b46a)](docs/api.md)
[![Official plugins](https://img.shields.io/badge/official%20plugins-50-d8b46a)](plugins)
[![Discord](https://img.shields.io/badge/Discord-join%20us-5865F2?logo=discord&logoColor=white)](https://discord.gg/xASbhwdaS)
[![Website](https://img.shields.io/badge/website-opencognit.com-d8b46a)](https://opencognit.com)

**[Build your first plugin](#build-your-first-plugin-in-five-minutes)** · [API reference](docs/api.md) · [Official plugins](plugins) · [Share your plugin](#share-your-plugin)

</div>

<table>
  <tr>
    <td width="33%"><a href="plugins/telegram"><img src="plugins/telegram/preview.png" alt="Telegram plugin"></a><br><b>Telegram</b>: agent status on your phone, answer from there</td>
    <td width="33%"><a href="plugins/todoist"><img src="plugins/todoist/preview.png" alt="Todoist plugin"></a><br><b>Todoist</b>: open tasks onto the board</td>
    <td width="33%"><a href="plugins/pomodoro"><img src="plugins/pomodoro/preview.png" alt="Pomodoro plugin"></a><br><b>Pomodoro</b>: focus timer in its own side panel</td>
  </tr>
  <tr>
    <td><a href="plugins/catppuccin-theme"><img src="plugins/catppuccin-theme/preview.png" alt="Catppuccin theme"></a><br><b>Catppuccin</b>: four flavors for app, terminals and editor</td>
    <td><a href="plugins/daily-report"><img src="plugins/daily-report/preview.png" alt="Daily report plugin"></a><br><b>Daily report</b>: done today vs. still open</td>
    <td><a href="plugins/webhook-notify"><img src="plugins/webhook-notify/preview.png" alt="Webhook notify plugin"></a><br><b>Webhook notify</b>: Slack, Discord or ntfy when an agent is done</td>
  </tr>
</table>

> **Status: alpha.** Plugins ship with OpenCognit 0.16. The API can still change; [`docs/api.md`](docs/api.md)
> and the official plugins here always match the current version.

## Contents

- [What a plugin can do](#what-a-plugin-can-do)
- [How plugins are isolated](#how-plugins-are-isolated)
- [Build your first plugin in five minutes](#build-your-first-plugin-in-five-minutes)
- [Anatomy of a plugin](#anatomy-of-a-plugin)
- [Walkthrough: ping your phone when an agent is done](#walkthrough-ping-your-phone-when-an-agent-is-done)
- [Recipes](#recipes)
- [Permissions](#permissions)
- [Limits](#limits)
- [Debugging](#debugging)
- [Share your plugin](#share-your-plugin)
- [Official plugins](#official-plugins)
- [This repository](#this-repository)

## What a plugin can do

| Extend | With | See it in |
|---|---|---|
| **Commands** in the command palette (<kbd>Ctrl</kbd>+<kbd>K</kbd>) | `opencognit.commands.register` | [daily-report](plugins/daily-report), [standup](plugins/standup) |
| **React to agents**: one finished, one asking something | events `session.done`, `session.question` | [webhook-notify](plugins/webhook-notify), [pushover](plugins/pushover) |
| **Talk to agents**: send them a message (the guardrails check it) | `opencognit.sessions.send` | [telegram](plugins/telegram), [notes](plugins/notes) |
| **Task sources**: issues and to-dos onto the board | `opencognit.tasks.add` / `update` + `net` | [todoist](plugins/todoist), [sentry-issues](plugins/sentry-issues), [gitlab-issues](plugins/gitlab-issues) |
| **Side panels**: your own HTML view in the “Plugins” tab | `contributes.panels` | [notes](plugins/notes), [dev-toolbox](plugins/dev-toolbox), [pomodoro](plugins/pomodoro) |
| **Settings**: a form on the plugin page; secrets go to the system keyring | `contributes.settings` | almost every plugin |
| **Your own server**: self-hosted GitLab, Jira, Gitea … | a setting of type `host` | [jira-server](plugins/jira-server), [mattermost](plugins/mattermost) |
| **Themes** for app, terminals and editor, as pure data | `contributes.themes` | [catppuccin-theme](plugins/catppuccin-theme), [nord-theme](plugins/nord-theme) |

Planned next: status bar items and tools that agents can call.

## How plugins are isolated

OpenCognit runs coding agents with access to your projects, so plugins are kept on a short leash:

- **Its own sandbox.** Every plugin runs in its own hidden window, with no Node, no file access, no shell and no
  other plugins in reach. `fetch`, `XMLHttpRequest` and `WebSocket` are blocked.
- **Network only where declared.** `opencognit.net.fetch` reaches only the hosts in the manifest, over `https`.
- **The user decides.** The install dialog lists every permission in plain words. An update that asks for more
  stays stopped until the user agrees again.
- **Agents stay protected.** A message a plugin sends to an agent passes the same guardrails as a message you type.
- **Secrets stay secret.** Tokens are stored encrypted in the system keyring, separately for each plugin.
- **One switch stops everything.** The user can pause all plugins at once.

As a plugin author, this means: ask for the smallest permissions that do the job. The install dialog shows them,
and the catalog review checks them.

## Build your first plugin in five minutes

You need [OpenCognit](https://opencognit.com) 0.16 or newer.

**1. Copy the template**

```sh
git clone https://github.com/OpenCognitOS/opencognit-plugins
cp -r opencognit-plugins/template/hello-world ~/my-plugin
cp opencognit-plugins/types/opencognit.d.ts ~/my-plugin/
```

Change the first line of `~/my-plugin/plugin.js` to `/// <reference path="./opencognit.d.ts" />` to get
autocompletion in VS Code and other editors.

**2. Load it**

In OpenCognit, open **Plugins → Add plugin → From folder** and pick `~/my-plugin`. Check the permissions and
install it. A plugin loaded from a folder runs in **developer mode**: every time you save, it reloads.

**3. Run it**

Press <kbd>Ctrl</kbd>+<kbd>K</kbd> and run **Say hello**. When an agent finishes, the plugin writes a line to its
log. To see the log, open the plugin's page and click **What did it do?**.

**4. Make it yours**

Give the plugin its own `id` and `name` in `opencognit-plugin.json`, then start writing. The template's code is
two calls:

```js
/// <reference path="./opencognit.d.ts" />

opencognit.commands.register('hello', 'Say hello', () => opencognit.notify('Hello from the plugin'))

opencognit.on('session.done', (e) => opencognit.log(`${e.label} is done`))
```

## Anatomy of a plugin

```
my-plugin/
  opencognit-plugin.json   manifest: who you are, what you add, which permissions you need
  plugin.js                background code: a plain script, no modules, no Node
  panel.html               optional: a side panel, with its own .js and .css files
  themes/*.json            optional: themes (colors only)
  preview.png              optional: 1600×1000 image for the card and the plugin page
  README.md                what it does, which permissions it needs and why
```

The manifest:

```json
{
  "id": "agent-ping",
  "name": "Agent ping",
  "version": "1.0.0",
  "description": "Pings your phone through ntfy when an agent is done.",
  "author": "Your Name",
  "license": "MIT",
  "homepage": "https://github.com/you/agent-ping",
  "main": "plugin.js",
  "contributes": { "events": ["session.done"] },
  "permissions": { "sessions": "read", "net": ["ntfy.sh"] }
}
```

| Field | Rules |
|---|---|
| `id` | `a-z`, `0-9` and `-`, 2 to 41 characters. It identifies the plugin for good, so never change it. |
| `name` | up to 60 characters |
| `version` | semver, e.g. `1.2.0`. Raise it with every release. |
| `description` | one sentence, up to 300 characters; shown on the card |
| `license` | an SPDX id, e.g. `MIT`; shown on the plugin page |
| `homepage` | an `https` link, usually your repository |
| `main` | the background script. Leave it out for a theme-only or panel-only plugin. |
| `contributes` | `events`, `settings`, `panels`, `themes` |
| `permissions` | `sessions`, `tasks`, `net`, `secrets`. An unknown permission makes the manifest invalid. |
| `locales` | translations, e.g. `"de": { "name": …, "description": …, "settings": … }` |

Every field in detail: [`docs/api.md`](docs/api.md).

## Walkthrough: ping your phone when an agent is done

A complete plugin that uses settings, a secret, the network, events, a command and translations. It sends a
push to the [ntfy](https://ntfy.sh) app on your phone.

**`opencognit-plugin.json`**

```json
{
  "id": "agent-ping",
  "name": "Agent ping",
  "version": "1.0.0",
  "description": "Pings your phone through ntfy when an agent is done.",
  "author": "Your Name",
  "license": "MIT",
  "main": "plugin.js",
  "permissions": { "sessions": "read", "net": ["ntfy.sh"] },
  "contributes": {
    "events": ["session.done"],
    "settings": [
      { "key": "topic", "label": "ntfy topic", "type": "secret", "placeholder": "my-secret-topic",
        "description": "Subscribe to the same topic in the ntfy app." }
    ]
  },
  "locales": {
    "de": { "name": "Agenten-Ping", "description": "Meldet per ntfy aufs Handy, wenn ein Agent fertig ist.",
            "settings": { "topic": { "label": "ntfy-Thema", "description": "Dasselbe Thema in der ntfy-App abonnieren." } } }
  }
}
```

**`plugin.js`**

```js
/// <reference path="./opencognit.d.ts" />

const TEXT = {
  en: { test: 'Agent ping: send a test', done: (l) => `${l} is done`, noTopic: 'Set an ntfy topic first' },
  de: { test: 'Agenten-Ping: Test senden', done: (l) => `${l} ist fertig`, noTopic: 'Erst ein ntfy-Thema eintragen' },
}

async function ping(text) {
  const topic = await opencognit.settings.get('topic')     // secret settings come from the keyring
  if (!topic) return false
  const res = await opencognit.net.fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
    method: 'POST',
    headers: { 'content-type': 'text/plain; charset=utf-8', title: 'OpenCognit' },
    body: text,
  })
  if (res.status >= 300) await opencognit.log(`ntfy answered ${res.status}`)
  return res.status < 300
}

;(async () => {
  const T = TEXT[await opencognit.locale()] ?? TEXT.en

  await opencognit.commands.register('test', T.test, async () => {
    if (!(await ping('Test from OpenCognit'))) await opencognit.notify(T.noTopic)
  })

  opencognit.on('session.done', (e) => void ping(T.done(e.label)))
})()
```

What happens when it runs:

- **When installing**, the user reads “See which agents run and when they finish” and “Connect to ntfy.sh, no
  other hosts”.
- **The settings form** appears on the plugin page. The topic is stored in the system keyring and is never shown
  again.
- **`net.fetch`** works only for `ntfy.sh`. Any other host is rejected, and the attempt shows up in the plugin's log.
- **The command** shows up in the palette in the app's language.

## Recipes

<details>
<summary><b>Pull tasks from a service every few minutes</b></summary>

Keep the IDs you have already imported in `storage`, so a task never lands on the board twice. This is the
pattern [todoist](plugins/todoist) and the other task sources use:

```js
let timer = null

async function sync() {
  const token = await opencognit.settings.get('token')
  if (!token) return
  const [ws] = await opencognit.workspaces.list()
  const res = await opencognit.net.fetch('https://api.example.com/tasks?assignee=me', {
    headers: { authorization: `Bearer ${token}` },
  })
  if (res.status !== 200) return opencognit.log(`sync failed: ${res.status}`)
  const seen = (await opencognit.storage.get('seen')) ?? {}
  for (const t of JSON.parse(res.body)) {
    if (seen[t.id]) continue
    const { id } = await opencognit.tasks.add(ws.id, t.title, t.url)
    seen[t.id] = id
  }
  await opencognit.storage.set('seen', seen)
}

async function schedule() {
  clearInterval(timer)
  const every = Number(await opencognit.settings.get('every')) || 10
  timer = setInterval(() => void sync(), Math.max(5, every) * 60_000)
}

opencognit.commands.register('sync', 'Example: sync now', sync)
opencognit.on('settings.changed', schedule)   // the user saved new settings
schedule()
```

Needs `"tasks": "write"`, the API host in `net`, and the settings `token` (`secret`) and `every` (`number`).
To close tasks on the service when they are done on the board, add `task.done` to `contributes.events` and
listen to it.

</details>

<details>
<summary><b>A command that copies text</b></summary>

`opencognit.clipboard.write` only works within 10 seconds after the user ran one of your commands (or clicked
in your panel), so a plugin can never overwrite the clipboard on its own.

```js
opencognit.commands.register('standup', 'Copy standup', async () => {
  const tasks = await opencognit.tasks.list()            // needs "tasks": "read"
  const done = tasks.filter((t) => t.status === 'done').map((t) => `• ${t.title}`)
  await opencognit.clipboard.write(`Done:\n${done.join('\n')}`)
  await opencognit.notify('Standup copied')
})
```

</details>

<details>
<summary><b>A side panel</b></summary>

A panel is an HTML page from your folder, shown in the side panel under the “Plugins” tab.

```json
"contributes": {
  "panels": [{ "id": "scratch", "title": "Scratchpad", "icon": "pencil", "entry": "panel.html" }]
}
```

```html
<!-- panel.html: no inline scripts, everything loads from your folder -->
<link rel="stylesheet" href="panel.css">
<textarea id="text"></textarea>
<script src="panel.js"></script>
```

```css
/* panel.css: the app's colors arrive as variables, so the panel fits every style and theme */
body { margin: 0; background: var(--oc-bg); color: var(--oc-text); font: 13px var(--oc-font); }
textarea { width: 100%; background: var(--oc-input); color: inherit; border: 1px solid var(--oc-border); border-radius: var(--oc-radius); }
```

```js
// panel.js: the same opencognit object, with the same permissions
const box = document.getElementById('text')
opencognit.storage.get('text').then((t) => (box.value = t ?? ''))
box.addEventListener('input', () => opencognit.storage.set('text', box.value))
```

Panel and background script talk with `opencognit.panel.post(data)` and `opencognit.on('panel.message', …)`.
Icons, `keepAlive` and all CSS variables: [docs/api.md → Panels](docs/api.md#panels).

</details>

<details>
<summary><b>A theme</b></summary>

A theme plugin is pure data: no `main`, no code and no permissions. One plugin can bring several variants.

```json
{
  "id": "my-theme", "name": "My Theme", "version": "1.0.0", "license": "MIT",
  "contributes": { "themes": [{ "id": "dark", "label": "My Theme Dark", "path": "themes/dark.json" }] }
}
```

`themes/dark.json` holds hex colors only. The app derives every other color from them and checks the contrast.
The logo stays gold, and corners keep the app's radius. The keys and contrast rules are in
[docs/api.md → Themes](docs/api.md#themes).

</details>

<details>
<summary><b>Talk to your own server</b></summary>

For self-hosted services, the user enters the address and confirms it in a separate prompt:

```json
"permissions": { "net": ["gitlab.com", "{setting:host}"] },
"contributes": { "settings": [{ "key": "host", "label": "Own GitLab server (optional)", "type": "host", "placeholder": "gitlab.example.com" }] }
```

`opencognit.settings.get('host')` returns the confirmed origin (`https://gitlab.example.com`), or `null` before
the user confirms one. The address rules (https, ports on the local network) are in
[docs/api.md → Your own server](docs/api.md#your-own-server-host-setting).

</details>

## Permissions

| Permission | Values | Allows |
|---|---|---|
| `sessions` | `read` | list agents, get `session.done` and `session.question` |
|  | `write` | also send agents a message (the guardrails check it) |
| `tasks` | `read` | read the board, get `task.done` |
|  | `write` | also create and change tasks |
| `net` | hosts | `https` to these hosts only, max. 10; `localhost:PORT` for local services; `{setting:key}` for a server the user enters |
| `secrets` | names | named values in the system keyring, only for this plugin, max. 10 |

Without any permission, a plugin can still use commands, notifications, its own settings and storage, the log and
the clipboard (right after a command).

**Never possible:** reading or writing files, running commands, Node modules, other plugins, the user's CLI
configuration.

## Limits

- 60 API calls per second
- 256 KB of `storage` per plugin
- 2 MB per `net.fetch` response; no redirects, no cookies
- 20 MB per plugin package
- 20 commands, 20 settings, 4 panels, 12 themes per plugin
- A plugin that crashes restarts at most three times in five minutes. A plugin that hangs is stopped.

## Debugging

- **Developer mode.** Load your plugin with **From folder**. Every save reloads it.
- **The log.** Open the plugin's page and click **What did it do?**. It shows your `opencognit.log(…)` lines and
  every call that was rejected, for example a host missing from `net` or a missing permission. Repeated lines are
  grouped.
- **Types.** [`types/opencognit.d.ts`](types/opencognit.d.ts) describes every call and event.
- **Errors when loading:**

  | Message | Usual cause |
  |---|---|
  | `opencognit-plugin.json is missing or invalid` | JSON syntax, an `id` with capital letters, a version that is not semver, or an unknown permission |
  | `The file named in the manifest is missing.` | `main` points to a file that does not exist |
  | `A panel page of the plugin is missing` | a panel's `entry` points to a file that does not exist |
  | `One of the plugin’s themes is invalid` | a color that is not hex, an unknown key, or too little contrast |

## Share your plugin

**Without review.** Put your plugin in a public git repository, with `opencognit-plugin.json` at the root.
Anyone can install it with **Plugins → Add plugin → From git address …**. The app marks it as **not reviewed**.

**In the catalog.** Reviewed plugins appear for every user under **Plugins**, marked as reviewed. To get listed:

1. Make sure your plugin meets the [review checklist](#review-checklist) below.
2. [Open a plugin submission](https://github.com/OpenCognitOS/opencognit-plugins/issues/new?template=plugin-submission.yml)
   with your repository, the full commit hash and a category.
3. We review the code at exactly that commit. If it passes, we add it to the catalog and sign it. The app only
   accepts a catalog with a valid signature, and it installs exactly the reviewed commit.

Updates follow the same path: a new submission with the new commit. Until then, users keep the reviewed version.
Add a `preview.png` (1600×1000, dark background, few and large elements) for a good-looking card.

### Review checklist

- [ ] The manifest is valid, and the `id` is not used by another plugin.
- [ ] Permissions are the smallest that do the job, and the README explains every host in `net`.
- [ ] No obfuscated or minified code unless its source is in the repository.
- [ ] No data leaves the computer except to the hosts the plugin obviously needs, such as its own service.
- [ ] Tokens only go through secret settings or `opencognit.secrets`, never into `storage` or the log.
- [ ] Messages to agents (`sessions.send`) are sent only on a clear user action, never on their own in a loop.
- [ ] The README says what the plugin does, which permissions it needs and why.
- [ ] The license allows redistribution.

A listed plugin that later breaks these rules is removed from the catalog.

## Official plugins

50 plugins by OpenCognit, MIT (the Material theme port keeps its Apache-2.0 license). Each folder is a working example.

| Category | Plugins |
|---|---|
| Notifications | [webhook-notify](plugins/webhook-notify) (Slack, Discord, ntfy) · [telegram](plugins/telegram) · [pushover](plugins/pushover) · [google-chat](plugins/google-chat) · [mattermost](plugins/mattermost) | · [slack](plugins/slack) · [discord](plugins/discord) · [microsoft-teams](plugins/microsoft-teams) · [matrix](plugins/matrix) · [rocket-chat](plugins/rocket-chat) · [zulip](plugins/zulip) · [gotify](plugins/gotify) · [home-assistant](plugins/home-assistant)
| Task sources | [todoist](plugins/todoist) · [trello](plugins/trello) · [asana](plugins/asana) · [clickup](plugins/clickup) · [notion-tasks](plugins/notion-tasks) · [sentry-issues](plugins/sentry-issues) · [gitlab-issues](plugins/gitlab-issues) · [gitea-issues](plugins/gitea-issues) · [jira-server](plugins/jira-server) | · [youtrack](plugins/youtrack) · [azure-devops](plugins/azure-devops) · [redmine](plugins/redmine) · [openproject](plugins/openproject) · [shortcut](plugins/shortcut) · [vikunja](plugins/vikunja)
| Reports | [daily-report](plugins/daily-report) · [standup](plugins/standup) · [weekly-report](plugins/weekly-report) |
| Panels | [notes](plugins/notes) · [dev-toolbox](plugins/dev-toolbox) · [pomodoro](plugins/pomodoro) |
| Themes | [catppuccin](plugins/catppuccin-theme) · [dracula](plugins/dracula-theme) · [everforest](plugins/everforest-theme) · [github](plugins/github-theme) · [gruvbox](plugins/gruvbox-theme) · [kanagawa](plugins/kanagawa-theme) · [nord](plugins/nord-theme) · [one-dark](plugins/one-dark-theme) · [rose-pine](plugins/rose-pine-theme) · [solarized](plugins/solarized-theme) · [tokyo-night](plugins/tokyo-night-theme) | · [ayu](plugins/ayu-theme) · [material](plugins/material-theme) · [monokai](plugins/monokai-theme) · [night-owl](plugins/night-owl-theme) · [synthwave-84](plugins/synthwave-84-theme)

Descriptions and permissions of each one: [`plugins/README.md`](plugins/README.md).

## This repository

| Folder | What |
|---|---|
| [`docs/api.md`](docs/api.md) | The complete API: manifest, settings, panels, themes, permissions, events, limits |
| [`types/opencognit.d.ts`](types/opencognit.d.ts) | Types for editor autocompletion |
| [`template/hello-world`](template/hello-world) | The smallest working plugin; copy it to start |
| [`plugins/`](plugins) | The official plugins |
| [`previews/`](previews) | How the preview images of the official plugins are rendered |

Found a bug in an official plugin, or have an idea for a new one? [Open an issue](https://github.com/OpenCognitOS/opencognit-plugins/issues).
Ported plugins keep their original license as `LICENSE-ORIGINAL` and name the original author in their README.

## License

Everything in this repository is [MIT](LICENSE). OpenCognit itself is a separate product and is not covered by
this license.
