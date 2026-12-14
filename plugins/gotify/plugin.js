/// <reference path="../../types/opencognit.d.ts" />
// Gotify: eine Push-Nachricht über den eigenen Gotify-Server (Adresse aus der host-Einstellung).

let T = null
const TEXT = {
  de: {
    test: 'Gotify: Testnachricht senden',
    testText: 'Testnachricht aus OpenCognit',
    done: (l) => `✅ **${l}** ist fertig`,
    question: (l, q) => `❓ **${l}** fragt: ${q}`,
    missing: 'Gotify ist noch nicht eingerichtet',
    missingBody: 'Plugins → Gotify → Details → Einstellungen',
    failed: (s) => `Gotify antwortet mit ${s}`,
    sent: 'Testnachricht gesendet',
  },
  en: {
    test: 'Gotify: send test message',
    testText: 'Test message from OpenCognit',
    done: (l) => `✅ **${l}** is done`,
    question: (l, q) => `❓ **${l}** asks: ${q}`,
    missing: 'Gotify is not set up yet',
    missingBody: 'Plugins → Gotify → Details → Settings',
    failed: (s) => `Gotify answered ${s}`,
    sent: 'Test message sent',
  },
}

class Missing extends Error {}

async function post(text, quiet, kind) {
  try {
    const s = await opencognit.settings.get()
    const res = await send(s, text, kind)
    if (res.status >= 300) {
      await opencognit.log(T.failed(res.status))
      if (!quiet) await opencognit.notify(T.failed(res.status))
      return false
    }
    return true
  } catch (err) {
    if (err instanceof Missing) {
      if (!quiet) await opencognit.notify(T.missing, T.missingBody)
    } else {
      await opencognit.log(String(err))
      if (!quiet) await opencognit.notify(T.failed(String(err)))
    }
    return false
  }
}

;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  await opencognit.commands.register('test', T.test, async () => {
    if (await post(T.testText, false, 'test')) await opencognit.notify(T.sent)
  })
  opencognit.on('session.done', async (e) => {
    if ((await opencognit.settings.get('onDone')) !== false) await post(T.done(e.label), true, 'done')
  })
  opencognit.on('session.question', async (e) => {
    if ((await opencognit.settings.get('onQuestion')) !== false) await post(T.question(e.label, (e.question || '').slice(0, 500)), true, 'question')
  })
})()

async function send(s, text, kind) {
  const token = String(s.token || '').trim()
  if (!s.host || !/^[\w.-]+$/.test(token)) throw new Missing()
  const high = Math.min(10, Math.max(0, Number(s.priority ?? 8) || 0))
  const priority = kind === 'question' ? high : Math.round(high / 2)
  return opencognit.net.fetch(`${s.host}/message`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-gotify-key': token }, body: JSON.stringify({ title: 'OpenCognit', message: text.replace(/\*\*/g, ''), priority }) })
}
