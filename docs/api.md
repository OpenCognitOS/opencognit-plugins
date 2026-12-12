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
| `main` | relative path to a `.js` file inside the folder |
| `contributes.events` | events the plugin wants (see below) |
| `permissions` | see below; unknown permissions make the manifest invalid |
| `contributes.settings` | form fields under Details → Settings (see below), max. 20 |
| `locales` | translations of name, description and setting texts, e.g. `"de"` |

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

Types: `text`, `secret`, `number`, `boolean`, `select`. `secret` values are stored in the system keyring and are
never shown again in the app; they have no default. Read them with `opencognit.settings.get()`; when the user
saves, the plugin gets the event `settings.changed`.

## Translations

```json
"locales": {
  "de": { "name": "Asana im Board", "description": "…", "settings": { "token": { "label": "API-Token" } } }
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

Panels (your own view in the sidebar), task sources and tools for agents.
