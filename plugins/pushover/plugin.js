/// <reference path="../../types/opencognit.d.ts" />
// Pushover: one push per finished agent or open question (api.pushover.net/1/messages.json).
let T = null
const TEXT = {
  de: { test: 'Pushover: Testmeldung senden', testText: 'Testmeldung aus OpenCognit', done: (l) => `${l} ist fertig`, question: (l) => `${l} fragt`, missing: 'Pushover ist noch nicht eingerichtet', missingBody: 'Plugins → Pushover → Details → Einstellungen', failed: (s) => `Pushover antwortet mit ${s}`, sent: 'Testmeldung gesendet' },
  en: { test: 'Pushover: send test message', testText: 'Test message from OpenCognit', done: (l) => `${l} is done`, question: (l) => `${l} asks`, missing: 'Pushover is not set up yet', missingBody: 'Plugins → Pushover → Details → Settings', failed: (s) => `Pushover answered ${s}`, sent: 'Test message sent' },
}
async function push(title, message, priority, quiet) {
  const s = await opencognit.settings.get()
  if (!s.user || !s.app) return quiet ? false : void opencognit.notify(T.missing, T.missingBody)
  const body = new URLSearchParams({ token: String(s.app), user: String(s.user), title, message: message || title, priority: String(priority) })
  const res = await opencognit.net.fetch('https://api.pushover.net/1/messages.json', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: body.toString() })
  if (res.status !== 200) {
    await opencognit.log(T.failed(res.status))
    if (!quiet) await opencognit.notify(T.failed(res.status))
    return false
  }
  return true
}
;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  await opencognit.commands.register('test', T.test, async () => {
    if (await push('OpenCognit', T.testText, 0, false)) await opencognit.notify(T.sent)
  })
  opencognit.on('session.done', async (e) => {
    if ((await opencognit.settings.get('onDone')) !== false) await push(T.done(e.label), '', -1, true)
  })
  opencognit.on('session.question', async (e) => {
    const s = await opencognit.settings.get()
    if (s.onQuestion !== false) await push(T.question(e.label), (e.question || '').slice(0, 900), Number(s.priority) || 0, true)
  })
})()
