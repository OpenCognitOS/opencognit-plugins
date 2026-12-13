# Plugin API (alpha)

A plugin is a folder with two files:

```
my-plugin/
  opencognit-plugin.json   manifest
  plugin.js                code (plain script, no modules, no Node)
```

## Manifest

```json
{
  "id": "asana-board",
  "name": "Asana on the board",
  "version": "1.2.0",
  "description": "Pulls your Asana tasks onto the board.",
  "author": "Example Ltd",
  "license": "MIT",
  "homepage": "https://github.com/example/asana-board",
  "main": "plugin.js",
  "contributes": { "events": ["session.done", "task.done"] },
  "permissions": {
    "net": ["app.asana.com"],
    "secrets": ["asanaToken"],
    "tasks": "write",
    "sessions": "read"
  }
}
```

| Field | Rules |
|---|---|
| `id` | `a-z`, `0-9`, `-`; 2–41 characters; never changes |
| `version` | semver, e.g. `1.2.0` |
| `license` | SPDX id shown on the plugin page, e.g. `MIT` |
| `main` | relative path to a `.js` file inside the folder; leave it out for a theme-only plugin |
| `contributes.events` | events the plugin wants (see below) |
| `permissions` | see below; unknown permissions make the manifest invalid |
| `contributes.settings` | form fields under Details → Settings (see below), max. 20 |
| `contributes.themes` | themes (see below), max. 12 |
| `locales` | translations of name, description, setting texts and theme names, e.g. `"de"` |

Put a `preview.png` (1600×1000) next to the manifest; it is shown on the card and the plugin page.

## Settings

```json
"contributes": {
  "settings": [
    { "key": "token", "label": "API token", "type": "secret" },
    { "key": "every", "label": "Check every … minutes", "type": "number", "default": 10 },
    { "key": "region", "label": "Region", "type": "select", "options": ["eu", "us"], "default": "eu" },
    { "key": "loud", "label": "Notify me", "type": "boolean", "default": true, "description": "shown under the field" }
  ]
}
```

Types: `text`, `secret`, `number`, `boolean`, `select` and `host` ([your own server](#your-own-server-host-setting)).
`description` (shown under the field) and `placeholder` are optional. `secret` values are stored in the system keyring and are
never shown again in the app; they have no default. Read them with `opencognit.settings.get()`; when the user
saves, the plugin gets the event `settings.changed`.

## Themes

A theme plugin is data only: no `main`, no code, no window, no permissions. One plugin can bring several themes
(e.g. light and dark variants), and any number of theme plugins can be installed side by side; the user picks one
under Settings → Appearance → Style.

```json
{
  "id": "dracula-theme", "name": "Dracula", "version": "1.0.0", "license": "MIT",
  "contributes": { "themes": [{ "id": "dracula", "label": "Dracula", "path": "themes/dracula.json" }] }
}
```

`themes/dracula.json` holds colors only (`#rgb`, `#rrggbb` or `#rrggbbaa`). The app derives every other color from them.

```json
{
  "base": "dark",
  "colors": {
    "background": "#282a36", "sidebar": "#21222c", "surface": "#343746", "border": "#44475a",
    "text": "#f8f8f2", "textMuted": "#a5adce", "accent": "#bd93f9",
    "success": "#50fa7b", "warning": "#ffb86c", "danger": "#ff5555", "info": "#8be9fd"
  },
  "terminal": { "background": "#282a36", "foreground": "#f8f8f2", "cursor": "#f8f8f2", "selection": "#44475a",
                "black": "#21222c", "red": "#ff5555", "…": "all 16 ANSI colors, bright ones as brightRed etc." },
  "syntax": { "keyword": "#ff79c6", "string": "#f1fa8c", "number": "#bd93f9", "comment": "#6272a4",
              "function": "#50fa7b", "type": "#8be9fd", "property": "#f8f8f2", "tag": "#ff79c6", "definition": "#50fa7b" }
}
```

- Required: `base` (`dark` or `light`) and the colors `background`, `surface`, `text`, `textMuted`, `accent`.
  Everything else is optional; missing terminal colors come from the built-in terminal colors.
- Unknown keys or anything that is not a hex color make the theme invalid.
- Contrast is checked: `text` on `background` and `surface` at least 4.5:1, `textMuted` 3:1,
  `accentText` on `accent` 3:1, terminal foreground on terminal background 4.5:1.
- `accentText` (text on accent buttons) is optional; the app picks black or white.
- The OpenCognit logo stays gold, and corners keep the app's radius. A theme only changes colors.

## Your own server (host setting)

For self-hosted services (GitLab, Jira Server, Gitea, Mattermost …) the user enters the address. Declare a
setting of type `host` and refer to it in `net`:

```json
"permissions": { "net": ["gitlab.com", "{setting:host}"] },
"contributes": { "settings": [{ "key": "host", "label": "Own GitLab server (optional)", "type": "host", "placeholder": "gitlab.example.com" }] }
```

- The install dialog shows it as “an address you enter yourself”. Nothing is allowed until the user enters an
  address and confirms it in a separate prompt; clearing the field revokes it.
- Only that one address: `https` by default; `http` and addresses on the user's network (`192.168.…`, `….local`)
  only with a port, and then only that port. No paths, credentials, link-local or public IP addresses.
- `opencognit.settings.get('host')` returns the confirmed origin (`https://gitlab.example.com`) or `null`.
- At most 3 host settings per plugin. A `host` setting has no default.

## Panels

A panel is your own view in the side panel. All panels share **one** tab, “Plugins”; the user picks
a panel from its menu. A panel is an HTML page from your plugin folder:

```json
"contributes": {
  "panels": [{ "id": "notes", "title": "Notes", "icon": "fileText", "entry": "panel.html", "keepAlive": false }]
}
```

- At most 4 panels per plugin; `title` up to 30 characters; translate it in `locales.de.panels`.
- `icon` is one of the app's icons: `puzzle`, `clock`, `fileText`, `pencil`, `code`, `kanban`, `chart`, `bell`, `globe`,
  `sparkles`, `star`, `terminal`, `layers`, `message`, `image`, `tag`, `palette`, `search`, `keyboard`, `target`,
  `sliders`, `inbox`, `shield`, `key`.
- `keepAlive: true` keeps the page loaded while the user looks at other tabs (otherwise it is closed and opened again).
- The page runs isolated like the plugin itself: no Node, no files, no outside network. Scripts, styles, images and
  fonts load only from your folder; inline styles are fine, inline scripts and `eval` are not.
- The page gets the same `opencognit` object with the same permissions. A panel needs no `main`; a plugin with
  `main` and a panel has both: the background keeps running, the panel shows it.
- Panel and background talk with `opencognit.panel.post(data)` and `opencognit.on('panel.message', …)`.
  The background hears `panel.opened` / `panel.closed`.
- `opencognit.panel.context()` and the `context` event tell the panel which workspace is active.
- The app's colors arrive as CSS variables, so a panel looks right in every style and theme:
  `--oc-bg`, `--oc-surface`, `--oc-input`, `--oc-hover`, `--oc-border`, `--oc-border-strong`, `--oc-text`,
  `--oc-text-strong`, `--oc-muted`, `--oc-faint`, `--oc-accent`, `--oc-accent-fg`, `--oc-success`, `--oc-warning`,
  `--oc-danger`, `--oc-font`, `--oc-mono`, `--oc-radius`.
- A click or key press in the panel counts like a command: `clipboard.write` works right after it.

## Translations

```json
"locales": {
  "de": { "name": "Asana im Board", "description": "…", "settings": { "token": { "label": "API-Token" } }, "themes": { "dark": "Dunkel" } }
}
```

The app shows the texts in its language and falls back to the main ones. For texts your code produces
(notifications, command titles), use `await opencognit.locale()` (`"de"` or `"en"`).

## Permissions

| Permission | Values | Allows |
|---|---|---|
| `sessions` | `read` / `write` | list agents and get their events / also send them messages (guardrails apply) |
| `tasks` | `read` / `write` | read the board / also create and change tasks |
| `net` | hosts | `https` to these hosts only; `localhost:PORT` / `127.0.0.1:PORT` for local services, one port each; max. 10 |
| `secrets` | names | store tokens encrypted in the system keyring, only for this plugin; max. 10 |

Not available at all: shell commands, Node modules, files, other plugins, the user's CLI configuration.

An update that asks for **more** permissions stays stopped until the user agrees again.

## The `opencognit` object

All calls return promises. A call without the matching permission is rejected and shows up in the plugin's log.

```js
// Commands in the command palette (Ctrl+K)
await opencognit.commands.register('report', 'Write daily report', async () => { … })

// Events
opencognit.on('session.done', (e) => { /* { sessionId, label, workspaceId } */ })

// Small things without permissions
await opencognit.notify('Title', 'optional text\nwith line breaks')
const lang = await opencognit.locale()                 // 'de' | 'en'
const settings = await opencognit.settings.get()       // all fields, secrets included
const token = await opencognit.settings.get('token')   // one field
await opencognit.clipboard.write(text)                 // only within 10 s after the user ran one of your commands
await opencognit.log('shows up under Details')
await opencognit.storage.set('key', { any: 'json' })   // max. 256 KB per plugin
const value = await opencognit.storage.get('key')

// With permissions
const token = await opencognit.secrets.get('asanaToken')                 // secrets
const res = await opencognit.net.fetch('https://app.asana.com/api/1.0/tasks', {
  method: 'GET', headers: { authorization: `Bearer ${token}` },
})                                                                       // net → { status, headers, body }
const workspaces = await opencognit.workspaces.list()                    // tasks or sessions
const tasks = await opencognit.tasks.list(workspaces[0].id)              // tasks: read
await opencognit.tasks.add(workspaces[0].id, 'Title', 'notes')           // tasks: write
await opencognit.tasks.update(taskId, { status: 'done' })                // tasks: write
const sessions = await opencognit.sessions.list()                        // sessions: read
await opencognit.sessions.send(sessionId, 'Please add tests')            // sessions: write
```

`fetch`, `XMLHttpRequest` and `WebSocket` are blocked inside the plugin. Use `opencognit.net.fetch`. It does not
follow redirects, sends no cookies and returns at most 2 MB.

## Events

| Event | Needs | Payload |
|---|---|---|
| `session.done` | `sessions` | `{ sessionId, label, workspaceId }` |
| `session.question` | `sessions` | `{ sessionId, label, workspaceId, question }` |
| `task.done` | `tasks` | `{ id, workspaceId, title }` |
| `settings.changed` | – | `{}` |
| `command` | – | handled for you by `commands.register` |

Tasks from `tasks.list` carry `createdAt` and `updatedAt` (milliseconds).

## Limits

- 60 calls per second; more are rejected.
- A crashed plugin restarts at most three times in five minutes; a hanging one is stopped.
- Package size up to 20 MB.
- The user can pause every plugin at once (kill switch).

## Coming next

Status bar items and tools for agents.
