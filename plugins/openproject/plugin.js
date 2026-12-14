/// <reference path="../../types/opencognit.d.ts" />
// OpenProject → board: open items become tasks (each once).

let T = null
const TEXT = {
  de: {
    cmd: 'OpenProject: abrufen',
    missing: 'OpenProject ist noch nicht eingerichtet',
    missingBody: 'Plugins → OpenProject → Details → Einstellungen',
    noWorkspace: 'Kein passender Workspace gefunden',
    added: (n) => (n === 1 ? '1 neue Aufgabe aus OpenProject' : `${n} neue Aufgaben aus OpenProject`),
    none: 'Nichts Neues in OpenProject',
    failed: 'OpenProject-Abruf fehlgeschlagen',
    http: (s) => (s === 401 || s === 403 ? 'Token ungültig oder ohne Rechte. In den Einstellungen erneuern.' : s === 404 ? 'Nicht gefunden. Server-Adresse prüfen.' : s === 429 ? 'Zu viele Anfragen. Später noch einmal.' : `HTTP ${s}`),
    closed: (t) => `In OpenProject erledigt: ${t}`,
  },
  en: {
    cmd: 'OpenProject: fetch',
    missing: 'OpenProject is not set up yet',
    missingBody: 'Plugins → OpenProject → Details → Settings',
    noWorkspace: 'No matching workspace found',
    added: (n) => (n === 1 ? '1 new task from OpenProject' : `${n} new tasks from OpenProject`),
    none: 'Nothing new in OpenProject',
    failed: 'OpenProject fetch failed',
    http: (s) => (s === 401 || s === 403 ? 'Token invalid or without access. Renew it in the settings.' : s === 404 ? 'Not found. Check the server address.' : s === 429 ? 'Too many requests. Try again later.' : `HTTP ${s}`),
    closed: (t) => `Done in OpenProject: ${t}`,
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

// OpenProject (Cloud oder eigener Server): offene, mir zugewiesene Arbeitspakete über API v3
const ready = (s) => !!(s.host && s.token)
const auth = (s) => ({ authorization: `Basic ${btoa('apikey:' + String(s.token).trim())}`, accept: 'application/hal+json' })
async function fetchItems(s) {
  const filters = JSON.stringify([{ assignee: { operator: '=', values: ['me'] } }, { status: { operator: 'o', values: [] } }])
  const q = new URLSearchParams({ filters, pageSize: '50', sortBy: JSON.stringify([['updatedAt', 'desc']]) })
  const res = await api(`${s.host}/api/v3/work_packages?${q}`, { headers: auth(s) })
  return (res?._embedded?.elements || []).map((w) => ({ id: String(w.id), title: `[#${w.id}] ${w.subject}`, notes: String(w.description?.raw || '').slice(0, 2000), url: `${s.host}/work_packages/${w.id}` }))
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
  await schedule()
})()
