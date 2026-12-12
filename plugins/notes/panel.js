/// <reference path="../../types/opencognit.d.ts" />
// Notizen: eine Notiz je Workspace (Speicher des Plugins), „An Agent geben“ und „Als Aufgabe“.
const TEXT = {
  de: {
    none: 'Kein Workspace ausgewählt', placeholder: 'Notizen, Ideen, offene Fragen …\n\nDie erste Zeile wird zum Titel, wenn du daraus eine Aufgabe machst.',
    saved: 'gespeichert', toAgent: 'An Agent geben', toTask: 'Als Aufgabe', send: 'Senden', noAgents: 'Kein Agent in diesem Workspace',
    sent: 'An den Agenten geschickt', queued: 'Wartet, bis der Agent frei ist', taskDone: 'Aufgabe angelegt', empty: 'Die Notiz ist leer',
    prefix: 'Notiz aus OpenCognit:\n\n',
  },
  en: {
    none: 'No workspace selected', placeholder: 'Notes, ideas, open questions …\n\nThe first line becomes the title when you turn it into a task.',
    saved: 'saved', toAgent: 'Hand to agent', toTask: 'Make a task', send: 'Send', noAgents: 'No agent in this workspace',
    sent: 'Sent to the agent', queued: 'Waits until the agent is free', taskDone: 'Task created', empty: 'The note is empty',
    prefix: 'Note from OpenCognit:\n\n',
  },
}
const $ = (id) => document.getElementById(id)
let T = TEXT.en
let ws = null
let timer = null

const key = () => `note:${ws ? ws.workspaceId : 'none'}`
const status = (text, bad) => {
  $('status').textContent = text
  $('status').classList.toggle('err', !!bad)
}

async function load(ctx) {
  if (timer) await save()
  ws = ctx && ctx.workspaceId ? ctx : null
  $('ws').textContent = ws ? ws.workspaceName : T.none
  $('text').disabled = !ws
  $('toAgent').disabled = $('toTask').disabled = !ws
  $('text').value = ws ? ((await opencognit.storage.get(key())) || '') : ''
  $('send').classList.remove('open')
  $('saved').textContent = ''
  status('')
}

async function save() {
  clearTimeout(timer)
  timer = null
  if (!ws) return
  await opencognit.storage.set(key(), $('text').value || null)
  $('saved').textContent = `· ${T.saved}`
}

$('text').addEventListener('input', () => {
  $('saved').textContent = ''
  clearTimeout(timer)
  timer = setTimeout(save, 600)
})

$('toTask').addEventListener('click', async () => {
  const text = $('text').value.trim()
  if (!text) return status(T.empty, true)
  const [first, ...rest] = text.split('\n')
  try {
    await opencognit.tasks.add(ws.workspaceId, first.replace(/^[#\-*\s[\]x]+/i, '').slice(0, 200) || first.slice(0, 200), rest.join('\n').trim())
    status(T.taskDone)
  } catch (e) {
    status(String(e.message || e), true)
  }
})

$('toAgent').addEventListener('click', async () => {
  if (!$('text').value.trim()) return status(T.empty, true)
  const sessions = (await opencognit.sessions.list()).filter((s) => s.workspaceId === ws.workspaceId)
  const sel = $('session')
  sel.innerHTML = ''
  for (const s of sessions) {
    const o = document.createElement('option')
    o.value = s.id
    o.textContent = `${s.label} · ${s.cli}`
    sel.appendChild(o)
  }
  if (!sessions.length) return status(T.noAgents, true)
  status('')
  $('send').classList.add('open')
})

$('sendNow').addEventListener('click', async () => {
  try {
    const r = await opencognit.sessions.send($('session').value, T.prefix + $('text').value.trim())
    status(r === 'queued' ? T.queued : T.sent)
    $('send').classList.remove('open')
  } catch (e) {
    status(String(e.message || e), true)
  }
})

;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  $('text').placeholder = T.placeholder
  $('toAgent').textContent = T.toAgent
  $('toTask').textContent = T.toTask
  $('sendNow').textContent = T.send
  opencognit.on('context', (ctx) => {
    if (!ws || !ctx || ctx.workspaceId !== ws.workspaceId) void load(ctx)
    else if (ctx.workspaceName !== ws.workspaceName) $('ws').textContent = ctx.workspaceName
  })
  await load(opencognit.panel.context())
})()
