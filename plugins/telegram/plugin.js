/// <reference path="../../types/opencognit.d.ts" />
// Telegram — after orca-telegram-bridge by HenryMa96 (MIT, see LICENSE-ORIGINAL): long polling (getUpdates),
// strict user allowlist, token in the keyring. Reduced to what OpenCognit's plugin API allows: status messages,
// replies to an agent, choosing the agent per chat. Messages to agents pass OpenCognit's guardrails.

const API = 'https://api.telegram.org'
let T = null
const TEXT = {
  de: {
    help: [
      'OpenCognit über Telegram',
      '/agents – laufende Agenten',
      '/use <Nr> – Agent für deine Nachrichten wählen',
      '/status – wer arbeitet, wer wartet',
      'Normale Nachricht → an den gewählten Agenten.',
      'Antwort auf eine Meldung → an genau diesen Agenten.',
    ].join('\n'),
    notAllowed: (id) => `Kein Zugriff. Deine Telegram-ID ist ${id} — trage sie in OpenCognit ein: Plugins → Telegram → Details → Einstellungen.`,
    askApp: (name, id) => [`${name} möchte per Telegram auf deine Agenten zugreifen`, `ID ${id} — nur eintragen, wenn du das bist`],
    none: 'Keine Agenten offen.',
    pick: 'Erst einen Agenten wählen: /agents, dann /use <Nr>.',
    picked: (l) => `Nachrichten gehen jetzt an ${l}.`,
    badNr: 'Diese Nummer gibt es nicht. /agents zeigt die Liste.',
    sent: (l) => `→ an ${l} gesendet`,
    queued: (l) => `→ ${l} arbeitet noch, Nachricht wartet`,
    blocked: (e) => `Nicht gesendet: ${e}`,
    done: (l) => `✅ ${l} ist fertig`,
    question: (l, q) => `❓ ${l} fragt:\n${q}\n\n(Antworte auf diese Nachricht, um ihm zu schreiben.)`,
    state: { working: 'arbeitet', waiting: 'wartet', idle: 'bereit', done: 'fertig' },
    tokenBad: 'Telegram: Bot-Token ungültig',
    started: 'Telegram verbunden',
  },
  en: {
    help: [
      'OpenCognit on Telegram',
      '/agents – open agents',
      '/use <no> – pick the agent for your messages',
      '/status – who works, who waits',
      'Plain message → to the picked agent.',
      'Reply to a notification → to exactly that agent.',
    ].join('\n'),
    notAllowed: (id) => `No access. Your Telegram ID is ${id} — add it in OpenCognit: Plugins → Telegram → Details → Settings.`,
    askApp: (name, id) => [`${name} wants to reach your agents via Telegram`, `ID ${id} — only add it if this is you`],
    none: 'No open agents.',
    pick: 'Pick an agent first: /agents, then /use <no>.',
    picked: (l) => `Messages now go to ${l}.`,
    badNr: 'No such number. /agents shows the list.',
    sent: (l) => `→ sent to ${l}`,
    queued: (l) => `→ ${l} is still working, message queued`,
    blocked: (e) => `Not sent: ${e}`,
    done: (l) => `✅ ${l} is done`,
    question: (l, q) => `❓ ${l} asks:\n${q}\n\n(Reply to this message to answer.)`,
    state: { working: 'working', waiting: 'waiting', idle: 'ready', done: 'done' },
    tokenBad: 'Telegram: bot token invalid',
    started: 'Telegram connected',
  },
}

let token = null
let allowed = new Set()
let generation = 0
// Telegram-Nachricht → Agent (für Antworten auf Meldungen), nur im Speicher
const replyTo = new Map()

async function tg(method, body) {
  const res = await opencognit.net.fetch(`${API}/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  })
  let data = null
  try {
    data = JSON.parse(res.body)
  } catch {}
  if (!data || !data.ok) {
    const err = new Error(`telegram ${method}: ${res.status} ${data?.description ?? ''}`)
    err.status = res.status
    throw err
  }
  return data.result
}

const say = (chatId, text, extra) => tg('sendMessage', { chat_id: chatId, text: text.slice(0, 4000), ...extra })

async function agents() {
  return (await opencognit.sessions.list()).slice(0, 30)
}

async function onMessage(msg) {
  const from = msg.from?.id
  const chatId = msg.chat?.id
  const text = String(msg.text ?? '').trim()
  if (!from || !chatId || !text) return
  if (!allowed.has(String(from))) {
    await say(chatId, T.notAllowed(from))
    const asked = (await opencognit.storage.get('asked')) ?? {}
    if (!asked[from]) {
      asked[from] = Date.now()
      await opencognit.storage.set('asked', asked)
      const name = [msg.from.first_name, msg.from.username ? `@${msg.from.username}` : ''].filter(Boolean).join(' ')
      await opencognit.notify(...T.askApp(name || 'Someone', from))
    }
    return
  }
  const [cmd, ...rest] = text.split(/\s+/)
  const picks = (await opencognit.storage.get('picks')) ?? {}
  if (cmd === '/start' || cmd === '/help') return say(chatId, T.help)
  if (cmd === '/agents' || cmd === '/status') {
    const list = await agents()
    if (!list.length) return say(chatId, T.none)
    return say(chatId, list.map((a, n) => `${n + 1}. ${a.label} · ${a.cli}${a.state ? ` · ${T.state[a.state] ?? a.state}` : ''}${picks[chatId] === a.id ? ' ◀' : ''}`).join('\n'))
  }
  if (cmd === '/use') {
    const list = await agents()
    const a = list[Number(rest[0]) - 1]
    if (!a) return say(chatId, T.badNr)
    picks[chatId] = a.id
    await opencognit.storage.set('picks', picks)
    return say(chatId, T.picked(a.label))
  }
  // Antwort auf eine Meldung → genau dieser Agent; sonst der gewählte
  const target = replyTo.get(`${chatId}:${msg.reply_to_message?.message_id}`) ?? picks[chatId]
  const agent = (await agents()).find((a) => a.id === target)
  if (!agent) return say(chatId, T.pick)
  try {
    const r = await opencognit.sessions.send(agent.id, text)
    await say(chatId, (r === 'queued' ? T.queued : T.sent)(agent.label))
  } catch (err) {
    await say(chatId, T.blocked(String(err?.message ?? err).replace(/^Error invoking remote method 'plugin:call': (Error: )?/, '')))
  }
}

async function poll(gen) {
  let offset = (await opencognit.storage.get('offset')) ?? 0
  let pause = 0
  while (gen === generation) {
    try {
      const updates = await tg('getUpdates', { offset, timeout: 15, allowed_updates: ['message'] })
      pause = 0
      for (const u of updates) {
        offset = u.update_id + 1
        if (u.message) await onMessage(u.message).catch((err) => opencognit.log(String(err)))
      }
      await opencognit.storage.set('offset', offset)
    } catch (err) {
      await opencognit.log(String(err))
      if (err.status === 401 || err.status === 404) {
        await opencognit.notify(T.tokenBad)
        return
      }
      pause = Math.min(60_000, pause ? pause * 2 : 5_000)
      await new Promise((r) => setTimeout(r, pause))
    }
  }
}

async function broadcast(text, sessionId) {
  if (!token) return
  for (const id of allowed) {
    try {
      const m = await say(Number(id), text)
      replyTo.set(`${id}:${m.message_id}`, sessionId)
      if (replyTo.size > 500) replyTo.delete(replyTo.keys().next().value)
    } catch (err) {
      await opencognit.log(String(err))
    }
  }
}

async function configure() {
  const s = await opencognit.settings.get()
  token = typeof s.token === 'string' && /^\d+:[\w-]+$/.test(s.token.trim()) ? s.token.trim() : null
  allowed = new Set(String(s.allowed ?? '').split(/[,\s]+/).filter((x) => /^\d+$/.test(x)))
  generation++
  if (!token) return
  try {
    await tg('setMyCommands', {
      commands: [
        { command: 'agents', description: 'agents / Agenten' },
        { command: 'use', description: 'pick an agent / Agent wählen' },
        { command: 'status', description: 'status' },
        { command: 'help', description: 'help / Hilfe' },
      ],
    })
    await opencognit.log(T.started)
  } catch (err) {
    await opencognit.log(String(err))
  }
  void poll(generation)
}

;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  opencognit.on('settings.changed', () => void configure())
  opencognit.on('session.done', async (e) => {
    if ((await opencognit.settings.get('onDone')) !== false) await broadcast(T.done(e.label), e.sessionId)
  })
  opencognit.on('session.question', async (e) => {
    if ((await opencognit.settings.get('onQuestion')) !== false) await broadcast(T.question(e.label, (e.question || '').slice(0, 1500)), e.sessionId)
  })
  await configure()
})()
