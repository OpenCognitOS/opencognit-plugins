/// <reference path="../../types/opencognit.d.ts" />
// Rocket.Chat: eine Nachricht je fertigem Agenten oder offener Frage, über einen eingehenden Webhook
// auf dem eigenen Server (Adresse aus der host-Einstellung).

let T = null
const TEXT = {
  de: {
    test: 'Rocket.Chat: Testnachricht senden',
    testText: 'Testnachricht aus OpenCognit',
    done: (l) => `✅ *${l}* ist fertig`,
    question: (l, q) => `❓ *${l}* fragt: ${q}`,
    missing: 'Rocket.Chat ist noch nicht eingerichtet',
    missingBody: 'Plugins → Rocket.Chat → Details → Einstellungen',
    failed: (s) => `Rocket.Chat antwortet mit ${s}`,
    sent: 'Testnachricht gesendet',
  },
  en: {
    test: 'Rocket.Chat: send test message',
    testText: 'Test message from OpenCognit',
    done: (l) => `✅ *${l}* is done`,
    question: (l, q) => `❓ *${l}* asks: ${q}`,
    missing: 'Rocket.Chat is not set up yet',
    missingBody: 'Plugins → Rocket.Chat → Details → Settings',
    failed: (s) => `Rocket.Chat answered ${s}`,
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
  const hook = String(s.hook || '').trim().replace(/^.*\/hooks\//, '')
  if (!s.host || !/^[\w-]+\/[\w-]+$/.test(hook)) throw new Missing()
  return opencognit.net.fetch(`${s.host}/hooks/${hook}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, alias: 'OpenCognit' }) })
}
