/// <reference path="../../types/opencognit.d.ts" />
// Microsoft Teams: eine Adaptive Card je fertigem Agenten oder offener Frage, über einen Workflows-Webhook.
// Die Adresse muss zum bestätigten Server (host-Einstellung) passen.

let T = null
const TEXT = {
  de: {
    test: 'Microsoft Teams: Testnachricht senden',
    testText: 'Testnachricht aus OpenCognit',
    done: (l) => `✅ **${l}** ist fertig`,
    question: (l, q) => `❓ **${l}** fragt: ${q}`,
    missing: 'Microsoft Teams ist noch nicht eingerichtet',
    missingBody: 'Plugins → Microsoft Teams → Details → Einstellungen',
    failed: (s) => `Microsoft Teams antwortet mit ${s}`,
    sent: 'Testnachricht gesendet',
  },
  en: {
    test: 'Microsoft Teams: send test message',
    testText: 'Test message from OpenCognit',
    done: (l) => `✅ **${l}** is done`,
    question: (l, q) => `❓ **${l}** asks: ${q}`,
    missing: 'Microsoft Teams is not set up yet',
    missingBody: 'Plugins → Microsoft Teams → Details → Settings',
    failed: (s) => `Microsoft Teams answered ${s}`,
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
  let url
  try { url = new URL(hook) } catch { throw new Missing() }
  if (!s.host || url.protocol !== 'https:' || new URL(s.host).hostname !== url.hostname) throw new Missing()
  const card = { type: 'AdaptiveCard', $schema: 'http://adaptivecards.io/schemas/adaptive-card.json', version: '1.4', body: [{ type: 'TextBlock', text, wrap: true }] }
  return opencognit.net.fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'message', attachments: [{ contentType: 'application/vnd.microsoft.card.adaptive', content: card }] }) })
}
