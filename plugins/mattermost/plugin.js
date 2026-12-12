/// <reference path="../../types/opencognit.d.ts" />
// Mattermost: eine Nachricht je fertigem Agenten oder offener Frage, über einen eingehenden Webhook
// auf dem eigenen Server (Adresse aus der host-Einstellung, vom Nutzer bestätigt).

let T = null
const TEXT = {
  de: {
    test: 'Mattermost: Testnachricht senden',
    testText: 'Testnachricht aus OpenCognit',
    done: (l) => `:white_check_mark: **${l}** ist fertig`,
    question: (l, q) => `:question: **${l}** fragt: ${q}`,
    missing: 'Mattermost ist noch nicht eingerichtet',
    missingBody: 'Plugins → Mattermost → Details → Einstellungen',
    failed: (s) => `Mattermost antwortet mit ${s}`,
    sent: 'Testnachricht gesendet',
  },
  en: {
    test: 'Mattermost: send test message',
    testText: 'Test message from OpenCognit',
    done: (l) => `:white_check_mark: **${l}** is done`,
    question: (l, q) => `:question: **${l}** asks: ${q}`,
    missing: 'Mattermost is not set up yet',
    missingBody: 'Plugins → Mattermost → Details → Settings',
    failed: (s) => `Mattermost answered ${s}`,
    sent: 'Test message sent',
  },
}

async function post(text, quiet) {
  const s = await opencognit.settings.get()
  const hook = String(s.hook || '').trim().replace(/^.*\/hooks\//, '')
  if (!s.host || !/^[A-Za-z0-9]+$/.test(hook)) return quiet ? false : void opencognit.notify(T.missing, T.missingBody)
  const res = await opencognit.net.fetch(`${s.host}/hooks/${hook}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, username: 'OpenCognit' }) })
  if (res.status >= 300) {
    await opencognit.log(T.failed(res.status))
    if (!quiet) await opencognit.notify(T.failed(res.status))
    return false
  }
  return true
}

;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  await opencognit.commands.register('test', T.test, async () => {
    if (await post(T.testText, false)) await opencognit.notify(T.sent)
  })
  opencognit.on('session.done', async (e) => {
    if ((await opencognit.settings.get('onDone')) !== false) await post(T.done(e.label), true)
  })
  opencognit.on('session.question', async (e) => {
    if ((await opencognit.settings.get('onQuestion')) !== false) await post(T.question(e.label, (e.question || '').slice(0, 500)), true)
  })
})()
