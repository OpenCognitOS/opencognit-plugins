/// <reference path="../../types/opencognit.d.ts" />
// Matrix: eine Nachricht in einem Raum über die Client-API (matrix.org oder eigener Homeserver).

let T = null
const TEXT = {
  de: {
    test: 'Matrix: Testnachricht senden',
    testText: 'Testnachricht aus OpenCognit',
    done: (l) => `✅ **${l}** ist fertig`,
    question: (l, q) => `❓ **${l}** fragt: ${q}`,
    missing: 'Matrix ist noch nicht eingerichtet',
    missingBody: 'Plugins → Matrix → Details → Einstellungen',
    failed: (s) => `Matrix antwortet mit ${s}`,
    sent: 'Testnachricht gesendet',
  },
  en: {
    test: 'Matrix: send test message',
    testText: 'Test message from OpenCognit',
    done: (l) => `✅ **${l}** is done`,
    question: (l, q) => `❓ **${l}** asks: ${q}`,
    missing: 'Matrix is not set up yet',
    missingBody: 'Plugins → Matrix → Details → Settings',
    failed: (s) => `Matrix answered ${s}`,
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
  const token = String(s.token || '').trim()
  const room = String(s.room || '').trim()
  if (!token || !/^![^:\s]+:[\w.-]+(:\d+)?$/.test(room)) throw new Missing()
  const base = s.host || 'https://matrix-client.matrix.org'
  const txn = `oc${Date.now()}${Math.random().toString(36).slice(2, 8)}`
  const html = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  return opencognit.net.fetch(`${base}/_matrix/client/v3/rooms/${encodeURIComponent(room)}/send/m.room.message/${txn}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ msgtype: 'm.notice', body: text.replace(/\*\*/g, ''), format: 'org.matrix.custom.html', formatted_body: html }),
  })
}
