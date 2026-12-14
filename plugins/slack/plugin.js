/// <reference path="../../types/opencognit.d.ts" />
// Slack: eine Nachricht je fertigem Agenten oder offener Frage, über einen eingehenden Webhook.

let T = null
const TEXT = {
  de: {
    test: 'Slack: Testnachricht senden',
    testText: 'Testnachricht aus OpenCognit',
    done: (l) => `✅ *${l}* ist fertig`,
    question: (l, q) => `❓ *${l}* fragt: ${q}`,
    missing: 'Slack ist noch nicht eingerichtet',
    missingBody: 'Plugins → Slack → Details → Einstellungen',
    failed: (s) => `Slack antwortet mit ${s}`,
    sent: 'Testnachricht gesendet',
  },
  en: {
    test: 'Slack: send test message',
    testText: 'Test message from OpenCognit',
    done: (l) => `✅ *${l}* is done`,
    question: (l, q) => `❓ *${l}* asks: ${q}`,
    missing: 'Slack is not set up yet',
    missingBody: 'Plugins → Slack → Details → Settings',
    failed: (s) => `Slack answered ${s}`,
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
  const hook = String(s.hook || '').trim()
  if (!/^https:\/\/hooks\.slack\.com\/services\/[\w/]+$/.test(hook)) throw new Missing()
  return opencognit.net.fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) })
}
