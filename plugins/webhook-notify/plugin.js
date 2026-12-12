/// <reference path="../../types/opencognit.d.ts" />
// Webhook notify: one message per finished agent or open question.
// The format follows the address: Slack ({text}), Discord ({content}), ntfy (plain text).

let T = null
const TEXT = {
  de: {
    test: 'Webhook: Testmeldung senden',
    testText: 'Testmeldung aus OpenCognit',
    done: (l) => `✅ ${l} ist fertig`,
    question: (l, q) => `❓ ${l} fragt: ${q}`,
    noUrl: 'Keine Webhook-Adresse eingetragen',
    noUrlBody: 'Plugins → Webhook notify → Details → Einstellungen',
    bad: 'Adresse wird nicht unterstützt',
    badBody: 'Erlaubt: Slack, Discord oder ntfy.sh',
    failed: (s) => `Webhook antwortet mit ${s}`,
    sent: 'Testmeldung gesendet',
  },
  en: {
    test: 'Webhook: send test message',
    testText: 'Test message from OpenCognit',
    done: (l) => `✅ ${l} is done`,
    question: (l, q) => `❓ ${l} asks: ${q}`,
    noUrl: 'No webhook address set',
    noUrlBody: 'Plugins → Webhook notify → Details → Settings',
    bad: 'Address not supported',
    badBody: 'Allowed: Slack, Discord or ntfy.sh',
    failed: (s) => `Webhook answered ${s}`,
    sent: 'Test message sent',
  },
}

function kind(url) {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:') return null
    if (u.hostname === 'hooks.slack.com') return 'slack'
    if ((u.hostname === 'discord.com' || u.hostname === 'discordapp.com') && u.pathname.startsWith('/api/webhooks/')) return 'discord'
    if (u.hostname === 'ntfy.sh' && u.pathname.length > 1) return 'ntfy'
  } catch {}
  return null
}

async function post(text, quiet) {
  const { url } = await opencognit.settings.get()
  if (!url) return quiet ? false : void opencognit.notify(T.noUrl, T.noUrlBody)
  const k = kind(url)
  if (!k) return quiet ? false : void opencognit.notify(T.bad, T.badBody)
  const res =
    k === 'ntfy'
      ? await opencognit.net.fetch(url, { method: 'POST', headers: { 'content-type': 'text/plain; charset=utf-8', title: 'OpenCognit' }, body: text })
      : await opencognit.net.fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(k === 'slack' ? { text } : { content: text }) })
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
