/// <reference path="../../types/opencognit.d.ts" />
// GitLab issues → board: open items become tasks (each once). Generated from a shared skeleton; the service part is
// in fetchItems() and complete().

let T = null
const TEXT = {
  de: {
    cmd: 'GitLab-Issues: abrufen',
    missing: 'GitLab issues ist noch nicht eingerichtet',
    missingBody: 'Plugins → GitLab issues → Details → Einstellungen',
    noWorkspace: 'Kein passender Workspace gefunden',
    added: (n) => (n === 1 ? '1 neue Aufgabe aus GitLab issues' : `${n} neue Aufgaben aus GitLab issues`),
    none: 'Nichts Neues in GitLab issues',
    failed: 'GitLab issues-Abruf fehlgeschlagen',
    http: (s) => (s === 401 || s === 403 ? 'Token ungültig oder ohne Rechte. In den Einstellungen erneuern.' : s === 404 ? 'Nicht gefunden. Einstellungen prüfen.' : s === 429 ? 'Zu viele Anfragen. Später noch einmal.' : `HTTP ${s}`),
    closed: (t) => `In GitLab issues erledigt: ${t}`,
  },
  en: {
    cmd: 'GitLab issues: fetch',
    missing: 'GitLab issues is not set up yet',
    missingBody: 'Plugins → GitLab issues → Details → Settings',
    noWorkspace: 'No matching workspace found',
    added: (n) => (n === 1 ? '1 new task from GitLab issues' : `${n} new tasks from GitLab issues`),
    none: 'Nothing new in GitLab issues',
    failed: 'GitLab issues fetch failed',
    http: (s) => (s === 401 || s === 403 ? 'Token invalid or without access. Renew it in the settings.' : s === 404 ? 'Not found. Check the settings.' : s === 429 ? 'Too many requests. Try again later.' : `HTTP ${s}`),
    closed: (t) => `Done in GitLab issues: ${t}`,
  },
}

class HttpError extends Error {
  constructor(status) {
    super(`HTTP ${status}`)
    this.status = status
  }
}
async function api(url, init = {}) {
  const res = await opencognit.net.fetch(url, init)
  if (res.status < 200 || res.status >= 300) throw new HttpError(res.status)
  return res.body ? JSON.parse(res.body) : null
}

// eigener Server (bestätigte Adresse aus der host-Einstellung) oder gitlab.com
const base = (s) => `${s.host || 'https://gitlab.com'}/api/v4`
const ready = (s) => !!s.token
const auth = (s) => ({ 'private-token': String(s.token) })
async function fetchItems(s) {
  const q = new URLSearchParams({ scope: 'assigned_to_me', state: 'opened', per_page: '50' })
  const project = String(s.project || '').trim()
  const path = project ? `/projects/${encodeURIComponent(project)}/issues` : '/issues'
  const list = await api(`${base(s)}${path}?${q}`, { headers: auth(s) })
  return (list || []).map((i) => ({ id: `${i.project_id}:${i.iid}`, title: `[${i.references?.short ?? '#' + i.iid}] ${i.title}`, notes: (i.description || '').slice(0, 2000), url: i.web_url }))
}
async function complete(s, id) {
  const [project, iid] = id.split(':')
  await api(`${base(s)}/projects/${encodeURIComponent(project)}/issues/${encodeURIComponent(iid)}?state_event=close`, { method: 'PUT', headers: auth(s) })
}

let running = false
async function sync(quiet) {
  if (running) return
  running = true
  try {
    const s = await opencognit.settings.get()
    if (!ready(s)) {
      if (!quiet) await opencognit.notify(T.missing, T.missingBody)
      return
    }
    const workspaces = await opencognit.workspaces.list()
    const want = String(s.workspace || '').trim().toLowerCase()
    const ws = want ? workspaces.find((w) => w.name.toLowerCase() === want) : workspaces[0]
    if (!ws) {
      if (!quiet) await opencognit.notify(T.noWorkspace)
      return
    }
    const items = await fetchItems(s)
    const seen = (await opencognit.storage.get('seen')) ?? {}
    let added = 0
    for (const i of items.slice(0, 50)) {
      if (seen[i.id]) continue
      const t = await opencognit.tasks.add(ws.id, i.title.slice(0, 200), [i.notes, i.url].filter(Boolean).join('\n\n').slice(0, 4000))
      seen[i.id] = t.id
      added++
    }
    const keys = Object.keys(seen)
    for (const k of keys.slice(0, Math.max(0, keys.length - 1000))) delete seen[k]
    await opencognit.storage.set('seen', seen)
    if (added || !quiet) await opencognit.notify(added ? T.added(added) : T.none)
  } catch (err) {
    const msg = err instanceof HttpError ? T.http(err.status) : String(err)
    await opencognit.log(msg)
    if (!quiet) await opencognit.notify(T.failed, msg)
  } finally {
    running = false
  }
}

// Aufgabe im Board erledigt → beim Dienst abschließen (wenn eingeschaltet und vom Dienst unterstützt)
async function onDone(e) {
  if (typeof complete !== 'function') return
  const s = await opencognit.settings.get()
  if (s.syncDone !== true) return
  const seen = (await opencognit.storage.get('seen')) ?? {}
  const itemId = Object.keys(seen).find((k) => seen[k] === e.id)
  if (!itemId) return
  try {
    await complete(s, itemId)
    await opencognit.log(T.closed(e.title))
  } catch (err) {
    await opencognit.log(err instanceof HttpError ? T.http(err.status) : String(err))
  }
}

let timer = null
async function schedule() {
  if (timer) clearInterval(timer)
  timer = null
  const every = Number(await opencognit.settings.get('every')) || 0
  if (every > 0) timer = setInterval(() => void sync(true), Math.max(5, every) * 60_000)
}

;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  await opencognit.commands.register('sync', T.cmd, () => sync(false))
  opencognit.on('settings.changed', () => void schedule())
  opencognit.on('task.done', (e) => void onDone(e))
  await schedule()
})()
