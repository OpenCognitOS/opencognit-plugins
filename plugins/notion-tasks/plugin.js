/// <reference path="../../types/opencognit.d.ts" />
// Notion tasks → board: open items become tasks (each once). Generated from a shared skeleton; the service part is
// in fetchItems() and complete().

let T = null
const TEXT = {
  de: {
    cmd: 'Notion-Aufgaben: abrufen',
    missing: 'Notion tasks ist noch nicht eingerichtet',
    missingBody: 'Plugins → Notion tasks → Details → Einstellungen',
    noWorkspace: 'Kein passender Workspace gefunden',
    added: (n) => (n === 1 ? '1 neue Aufgabe aus Notion tasks' : `${n} neue Aufgaben aus Notion tasks`),
    none: 'Nichts Neues in Notion tasks',
    failed: 'Notion tasks-Abruf fehlgeschlagen',
    http: (s) => (s === 401 || s === 403 ? 'Token ungültig oder ohne Rechte. In den Einstellungen erneuern.' : s === 404 ? 'Nicht gefunden. Einstellungen prüfen.' : s === 429 ? 'Zu viele Anfragen. Später noch einmal.' : `HTTP ${s}`),
    closed: (t) => `In Notion tasks erledigt: ${t}`,
  },
  en: {
    cmd: 'Notion tasks: fetch',
    missing: 'Notion tasks is not set up yet',
    missingBody: 'Plugins → Notion tasks → Details → Settings',
    noWorkspace: 'No matching workspace found',
    added: (n) => (n === 1 ? '1 new task from Notion tasks' : `${n} new tasks from Notion tasks`),
    none: 'Nothing new in Notion tasks',
    failed: 'Notion tasks fetch failed',
    http: (s) => (s === 401 || s === 403 ? 'Token invalid or without access. Renew it in the settings.' : s === 404 ? 'Not found. Check the settings.' : s === 429 ? 'Too many requests. Try again later.' : `HTTP ${s}`),
    closed: (t) => `Done in Notion tasks: ${t}`,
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

const BASE = 'https://api.notion.com/v1'
const ready = (s) => !!s.token && /^[0-9a-f-]{32,36}$/i.test(String(s.database || '').trim())
const auth = (s) => ({ authorization: `Bearer ${s.token}`, 'notion-version': '2025-09-03', 'content-type': 'application/json' })
let sourceId = null
async function source(s) {
  if (sourceId) return sourceId
  const db = await api(`${BASE}/databases/${String(s.database).trim()}`, { headers: auth(s) })
  sourceId = db?.data_sources?.[0]?.id ?? null
  return sourceId
}
const plain = (rich) => (rich || []).map((r) => r.plain_text).join('')
function isDone(page, s) {
  const p = page.properties?.[String(s.doneProperty || 'Status')]
  if (!p) return false
  if (p.type === 'checkbox') return p.checkbox === true
  const name = p.status?.name ?? p.select?.name
  return !!name && name.toLowerCase() === String(s.doneValue || 'Done').toLowerCase()
}
async function fetchItems(s) {
  const id = await source(s)
  if (!id) return []
  const data = await api(`${BASE}/data_sources/${id}/query`, { method: 'POST', headers: auth(s), body: JSON.stringify({ page_size: 50 }) })
  return (data?.results ?? [])
    .filter((p) => !p.archived && !p.in_trash && !isDone(p, s))
    .map((p) => {
      const title = Object.values(p.properties || {}).find((x) => x.type === 'title')
      return { id: p.id, title: plain(title?.title) || 'Untitled', notes: '', url: p.url }
    })
}
async function complete(s, id) {
  const page = await api(`${BASE}/pages/${id}`, { headers: auth(s) })
  const key = String(s.doneProperty || 'Status')
  const p = page?.properties?.[key]
  if (!p) return
  const value = p.type === 'checkbox' ? { checkbox: true } : p.type === 'status' ? { status: { name: String(s.doneValue || 'Done') } } : { select: { name: String(s.doneValue || 'Done') } }
  await api(`${BASE}/pages/${id}`, { method: 'PATCH', headers: auth(s), body: JSON.stringify({ properties: { [key]: value } }) })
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
