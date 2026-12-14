/// <reference path="../../types/opencognit.d.ts" />
// Azure DevOps Boards → board: open items become tasks (each once).

let T = null
const TEXT = {
  de: {
    cmd: 'Azure DevOps Boards: abrufen',
    missing: 'Azure DevOps Boards ist noch nicht eingerichtet',
    missingBody: 'Plugins → Azure DevOps Boards → Details → Einstellungen',
    noWorkspace: 'Kein passender Workspace gefunden',
    added: (n) => (n === 1 ? '1 neue Aufgabe aus Azure DevOps Boards' : `${n} neue Aufgaben aus Azure DevOps Boards`),
    none: 'Nichts Neues in Azure DevOps Boards',
    failed: 'Azure DevOps Boards-Abruf fehlgeschlagen',
    http: (s) => (s === 401 || s === 403 ? 'Token ungültig oder ohne Rechte. In den Einstellungen erneuern.' : s === 404 ? 'Nicht gefunden. Server-Adresse prüfen.' : s === 429 ? 'Zu viele Anfragen. Später noch einmal.' : `HTTP ${s}`),
    closed: (t) => `In Azure DevOps Boards erledigt: ${t}`,
  },
  en: {
    cmd: 'Azure DevOps Boards: fetch',
    missing: 'Azure DevOps Boards is not set up yet',
    missingBody: 'Plugins → Azure DevOps Boards → Details → Settings',
    noWorkspace: 'No matching workspace found',
    added: (n) => (n === 1 ? '1 new task from Azure DevOps Boards' : `${n} new tasks from Azure DevOps Boards`),
    none: 'Nothing new in Azure DevOps Boards',
    failed: 'Azure DevOps Boards fetch failed',
    http: (s) => (s === 401 || s === 403 ? 'Token invalid or without access. Renew it in the settings.' : s === 404 ? 'Not found. Check the server address.' : s === 429 ? 'Too many requests. Try again later.' : `HTTP ${s}`),
    closed: (t) => `Done in Azure DevOps Boards: ${t}`,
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

// Azure DevOps Boards: WIQL-Abfrage auf mir zugewiesene, offene Work Items, dann Titel nachladen
const seg = (v) => encodeURIComponent(String(v || '').trim())
const ready = (s) => !!(s.org && s.project && s.token)
const base = (s) => `https://dev.azure.com/${seg(s.org)}`
const auth = (s) => ({ authorization: `Basic ${btoa(':' + String(s.token).trim())}`, accept: 'application/json' })
async function fetchItems(s) {
  const wiql = "Select [System.Id] From WorkItems Where [System.AssignedTo] = @Me And [System.TeamProject] = @project And [System.State] Not In ('Done', 'Closed', 'Removed', 'Resolved') Order By [System.ChangedDate] Desc"
  const res = await api(`${base(s)}/${seg(s.project)}/_apis/wit/wiql?api-version=7.1&$top=50`, { method: 'POST', headers: { ...auth(s), 'content-type': 'application/json' }, body: JSON.stringify({ query: wiql }) })
  const ids = (res?.workItems || []).map((w) => w.id).slice(0, 50)
  if (!ids.length) return []
  const items = await api(`${base(s)}/_apis/wit/workitems?ids=${ids.join(',')}&fields=System.Title,System.Description,System.WorkItemType&api-version=7.1`, { headers: auth(s) })
  const strip = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
  return (items?.value || []).map((w) => ({ id: String(w.id), title: `[${w.fields['System.WorkItemType'] || 'Item'} ${w.id}] ${w.fields['System.Title']}`, notes: strip(w.fields['System.Description']).slice(0, 2000), url: `${base(s)}/${seg(s.project)}/_workitems/edit/${w.id}` }))
}
async function complete(s, id) {
  await api(`${base(s)}/_apis/wit/workitems/${encodeURIComponent(id)}?api-version=7.1`, { method: 'PATCH', headers: { ...auth(s), 'content-type': 'application/json-patch+json' }, body: JSON.stringify([{ op: 'add', path: '/fields/System.State', value: String(s.doneState || 'Done') }]) })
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
