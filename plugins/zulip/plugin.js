/// <reference path="../../types/opencognit.d.ts" />
// Zulip: eine Nachricht je fertigem Agenten oder offener Frage in einem Stream (Bot-Konto, REST-API).

let T = null
const TEXT = {
  de: {
    test: 'Zulip: Testnachricht senden',
    testText: 'Testnachricht aus OpenCognit',
    done: (l) => `✅ **${l}** ist fertig`,
    question: (l, q) => `❓ **${l}** fragt: ${q}`,
    missing: 'Zulip ist noch nicht eingerichtet',
    missingBody: 'Plugins → Zulip → Details → Einstellungen',
    failed: (s) => `Zulip antwortet mit ${s}`,
    sent: 'Testnachricht gesendet',
  },
  en: {
    test: 'Zulip: send test message',
    testText: 'Test message from OpenCognit',
    done: (l) => `✅ **${l}** is done`,
    question: (l, q) => `❓ **${l}** asks: ${q}`,
    missing: 'Zulip is not set up yet',
    missingBody: 'Plugins → Zulip → Details → Settings',
    failed: (s) => `Zulip answered ${s}`,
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

async function send(s, text) {
  const email = String(s.email || '').trim()
  const token = String(s.token || '').trim()
  if (!s.host || !/^[^\s@]+@[^\s@]+$/.test(email) || !token) throw new Missing()
  const body = new URLSearchParams({ type: 'stream', to: String(s.stream || 'general'), topic: String(s.topic || 'OpenCognit'), content: text })
  return opencognit.net.fetch(`${s.host}/api/v1/messages`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: `Basic ${btoa(email + ':' + token)}` }, body: body.toString() })
}
