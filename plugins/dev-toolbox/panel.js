/// <reference path="../../types/opencognit.d.ts" />
// Dev Toolbox: alles läuft lokal im Panel, ohne Netz und ohne Rechte.
const TEXT = {
  de: { input: 'Eingabe', output: 'Ergebnis', copy: 'Kopieren', copied: 'In der Zwischenablage', format: 'Formatieren', minify: 'Minimieren', encode: 'Kodieren', decode: 'Dekodieren', generate: 'Neu erzeugen', now: 'Jetzt', invalid: 'Ungültig', header: 'Header', payload: 'Payload', expires: 'läuft ab', expired: 'abgelaufen', local: 'Lokal', utc: 'UTC', seconds: 'Sekunden', ms: 'Millisekunden', relative: 'Relativ' },
  en: { input: 'Input', output: 'Result', copy: 'Copy', copied: 'Copied to the clipboard', format: 'Format', minify: 'Minify', encode: 'Encode', decode: 'Decode', generate: 'Generate', now: 'Now', invalid: 'Invalid', header: 'Header', payload: 'Payload', expires: 'expires', expired: 'expired', local: 'Local', utc: 'UTC', seconds: 'Seconds', ms: 'Milliseconds', relative: 'Relative' },
}
let T = TEXT.en
let lang = 'en'
const $ = (id) => document.getElementById(id)
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
let plain = ''

const show = (text, html) => {
  plain = text
  $('output').classList.remove('err')
  $('output').innerHTML = html ?? esc(text)
}
const fail = (msg) => {
  plain = ''
  $('output').classList.add('err')
  $('output').textContent = `${T.invalid}: ${msg}`
}
const highlight = (json) =>
  esc(json).replace(/("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g, (m, str, colon, lit) =>
    str ? (colon ? `<span class="k">${str}</span>${colon}` : `<span class="s">${str}</span>`) : lit ? `<span class="b">${m}</span>` : `<span class="n">${m}</span>`,
  )
const b64enc = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s)))
const b64dec = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, '') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)))
const rtf = () => new Intl.RelativeTimeFormat(lang, { numeric: 'auto' })
const relative = (ms) => {
  const d = (ms - Date.now()) / 1000
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]]
  const [u, s] = units.find(([, s]) => Math.abs(d) >= s) || units[5]
  return rtf().format(Math.round(d / s), u)
}

const TOOLS = {
  json: {
    label: 'JSON', sample: '{"user":{"id":42,"name":"Mara","roles":["admin","dev"]},"active":true}',
    actions: { format: (s) => JSON.stringify(JSON.parse(s), null, 2), minify: (s) => JSON.stringify(JSON.parse(s)) },
    html: (out) => highlight(out),
  },
  base64: { label: 'Base64', sample: 'Hallo OpenCognit', actions: { encode: b64enc, decode: b64dec } },
  jwt: {
    label: 'JWT', sample: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0IiwibmFtZSI6Ik1hcmEiLCJleHAiOjE5MDAwMDAwMDB9.c2lnbmF0dXJl',
    actions: {
      decode: (s) => {
        const [h, p] = s.trim().split('.')
        if (!h || !p) throw new Error('header.payload.signature')
        const header = JSON.parse(b64dec(h))
        const payload = JSON.parse(b64dec(p))
        const exp = typeof payload.exp === 'number' ? `\n// exp: ${new Date(payload.exp * 1000).toLocaleString(lang)} (${payload.exp * 1000 < Date.now() ? T.expired : T.expires} ${relative(payload.exp * 1000)})` : ''
        return `// ${T.header}\n${JSON.stringify(header, null, 2)}\n\n// ${T.payload}\n${JSON.stringify(payload, null, 2)}${exp}`
      },
    },
    html: (out) => highlight(out),
  },
  url: { label: 'URL', sample: 'https://example.com/suche?q=grüße & mehr', actions: { encode: (s) => encodeURIComponent(s), decode: (s) => decodeURIComponent(s) } },
  uuid: { label: 'UUID', sample: '', noInput: true, actions: { generate: () => Array.from({ length: 5 }, () => crypto.randomUUID()).join('\n') } },
  time: {
    label: 'Zeit', sample: String(Math.floor(Date.now() / 1000)),
    actions: {
      decode: (s) => {
        const v = s.trim()
        const n = Number(v)
        const ms = /^\d+$/.test(v) ? (v.length > 11 ? n : n * 1000) : Date.parse(v)
        if (!Number.isFinite(ms)) throw new Error('timestamp / date')
        const d = new Date(ms)
        return `${T.local}: ${d.toLocaleString(lang)}\n${T.utc}: ${d.toISOString()}\n${T.seconds}: ${Math.floor(ms / 1000)}\n${T.ms}: ${ms}\n${T.relative}: ${relative(ms)}`
      },
      now: () => String(Math.floor(Date.now() / 1000)),
    },
  },
  hash: {
    label: 'SHA', sample: 'OpenCognit',
    actions: {
      encode: async (s) => {
        const out = []
        for (const alg of ['SHA-1', 'SHA-256', 'SHA-512']) {
          const buf = await crypto.subtle.digest(alg, new TextEncoder().encode(s))
          out.push(`${alg}\n${[...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')}`)
        }
        return out.join('\n\n')
      },
    },
  },
}

let current = 'json'
async function run(action) {
  const tool = TOOLS[current]
  try {
    const out = await tool.actions[action]($('input').value)
    if (action === 'now') {
      $('input').value = out
      return run('decode')
    }
    show(out, tool.html ? tool.html(out) : undefined)
  } catch (e) {
    fail(e.message || String(e))
  }
}

function pick(id) {
  current = id
  const tool = TOOLS[id]
  for (const b of $('tools').children) b.setAttribute('aria-pressed', String(b.dataset.id === id))
  $('input').value = tool.sample
  $('input').style.display = $('inLabel').style.display = tool.noInput ? 'none' : ''
  $('actions').innerHTML = ''
  Object.keys(tool.actions).forEach((a, i) => {
    const b = document.createElement('button')
    b.textContent = T[a]
    if (i === 0) b.className = 'primary'
    b.addEventListener('click', () => run(a))
    $('actions').appendChild(b)
  })
  void run(Object.keys(tool.actions)[0])
}

$('copy').addEventListener('click', async () => {
  if (!plain) return
  try {
    await opencognit.clipboard.write(plain)
    $('note').textContent = T.copied
  } catch (e) {
    $('note').textContent = String(e.message || e)
  }
  setTimeout(() => ($('note').textContent = ''), 2000)
})

;(async () => {
  lang = (await opencognit.locale()) === 'de' ? 'de' : 'en'
  T = TEXT[lang]
  TOOLS.time.label = lang === 'de' ? 'Zeitstempel' : 'Timestamp'
  $('inLabel').textContent = T.input
  $('outLabel').textContent = T.output
  $('copy').textContent = T.copy
  for (const [id, tool] of Object.entries(TOOLS)) {
    const b = document.createElement('button')
    b.className = 'chip'
    b.dataset.id = id
    b.textContent = tool.label
    b.addEventListener('click', () => pick(id))
    $('tools').appendChild(b)
  }
  pick('json')
})()
