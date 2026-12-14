/// <reference path="../../types/opencognit.d.ts" />
// Home Assistant: ruft den Webhook-Auslöser einer Automation auf; die Automation entscheidet, was passiert
// (Daten: event = done | question | test, agent, text).

let T = null
const TEXT = {
  de: {
    test: 'Home Assistant: Testnachricht senden',
    testText: 'Testnachricht aus OpenCognit',
    done: (l) => `✅ ${l} ist fertig`,
    question: (l, q) => `❓ ${l} fragt: ${q}`,
    missing: 'Home Assistant ist noch nicht eingerichtet',
    missingBody: 'Plugins → Home Assistant → Details → Einstellungen',
    failed: (s) => `Home Assistant antwortet mit ${s}`,
    sent: 'Testnachricht gesendet',
  },
  en: {
    test: 'Home Assistant: send test message',
    testText: 'Test message from OpenCognit',
    done: (l) => `✅ ${l} is done`,
    question: (l, q) => `❓ ${l} asks: ${q}`,
    missing: 'Home Assistant is not set up yet',
    missingBody: 'Plugins → Home Assistant → Details → Settings',
    failed: (s) => `Home Assistant answered ${s}`,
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
  const hook = String(s.hook || '').trim().replace(/^.*\/api\/webhook\//, '')
  if (!s.host || !/^[\w-]+$/.test(hook)) throw new Missing()
  const agent = (text.match(/\s(.+?)\s(?:is done|ist fertig|asks|fragt)/) || [])[1] || ''
  return opencognit.net.fetch(`${s.host}/api/webhook/${hook}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ event: kind, agent, text }) })
}
