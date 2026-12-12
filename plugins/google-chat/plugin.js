/// <reference path="../../types/opencognit.d.ts" />
// Google Chat: incoming webhook of a space ({ text }).
let T = null
const TEXT = {
  de: { test: 'Google Chat: Testmeldung senden', testText: 'Testmeldung aus OpenCognit', done: (l) => `✅ *${l}* ist fertig`, question: (l, q) => `❓ *${l}* fragt: ${q}`, missing: 'Keine Webhook-Adresse eingetragen', missingBody: 'Plugins → Google Chat → Details → Einstellungen', bad: 'Das ist keine Google-Chat-Webhook-Adresse', failed: (s) => `Google Chat antwortet mit ${s}`, sent: 'Testmeldung gesendet' },
  en: { test: 'Google Chat: send test message', testText: 'Test message from OpenCognit', done: (l) => `✅ *${l}* is done`, question: (l, q) => `❓ *${l}* asks: ${q}`, missing: 'No webhook address set', missingBody: 'Plugins → Google Chat → Details → Settings', bad: 'That is not a Google Chat webhook address', failed: (s) => `Google Chat answered ${s}`, sent: 'Test message sent' },
}
const ok = (url) => {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && u.hostname === 'chat.googleapis.com' && u.pathname.startsWith('/v1/spaces/')
  } catch {
    return false
  }
}
async function post(text, quiet) {
  const { url } = await opencognit.settings.get()
  if (!url) return quiet ? false : void opencognit.notify(T.missing, T.missingBody)
  if (!ok(url)) return quiet ? false : void opencognit.notify(T.bad)
  const res = await opencognit.net.fetch(url, { method: 'POST', headers: { 'content-type': 'application/json; charset=UTF-8' }, body: JSON.stringify({ text }) })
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
    if ((await opencognit.settings.get('onQuestion')) !== false) await post(T.question(e.label, (e.question || '').slice(0, 1500)), true)
  })
})()
