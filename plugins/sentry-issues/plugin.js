/// <reference path="../../types/opencognit.d.ts" />
// Sentry issues — the Sentry API part is ported from orca-sentry-issues by Vladislav009 (MIT, see LICENSE-ORIGINAL).
// Instead of a panel, new issues become tasks on the board; each issue is added once.

let T = null
const TEXT = {
  de: {
    cmd: 'Sentry-Issues holen',
    missing: 'Sentry ist noch nicht eingerichtet',
    missingBody: 'Plugins → Sentry issues → Details → Einstellungen: Organisation und Token',
    noWorkspace: 'Kein passender Workspace gefunden',
    added: (n) => (n === 1 ? '1 neues Issue im Board' : `${n} neue Issues im Board`),
    none: 'Keine neuen Issues',
    http: {
      400: 'Sentry lehnt die Suche ab. Suche und Projekt-ID prüfen.',
      401: 'Token ungültig. In den Einstellungen erneuern.',
      403: 'Kein Zugriff. Token braucht event:read und Zugriff auf die Organisation.',
      404: 'Organisation nicht gefunden. Slug und Region prüfen.',
      429: 'Sentry begrenzt gerade die Anfragen. Später noch einmal.',
    },
    other: (s) => `Sentry antwortet mit HTTP ${s}`,
    failed: 'Sentry-Abruf fehlgeschlagen',
    notes: (i) => `Sentry ${i.shortId} · ${i.level} · ${i.count}× · ${i.userCount} Nutzer\n${i.culprit}\n\nZuletzt: ${i.lastSeen}\n${i.permalink}`,
  },
  en: {
    cmd: 'Fetch Sentry issues',
    missing: 'Sentry is not set up yet',
    missingBody: 'Plugins → Sentry issues → Details → Settings: organization and token',
    noWorkspace: 'No matching workspace found',
    added: (n) => (n === 1 ? '1 new issue on the board' : `${n} new issues on the board`),
    none: 'No new issues',
    http: {
      400: 'Sentry rejected the search. Check search and project ID.',
      401: 'Token invalid. Renew it in the settings.',
      403: 'No access. The token needs event:read and access to the organization.',
      404: 'Organization not found. Check slug and region.',
      429: 'Sentry is rate limiting. Try again later.',
    },
    other: (s) => `Sentry answered HTTP ${s}`,
    failed: 'Sentry fetch failed',
    notes: (i) => `Sentry ${i.shortId} · ${i.level} · ${i.count}× · ${i.userCount} users\n${i.culprit}\n\nLast seen: ${i.lastSeen}\n${i.permalink}`,
  },
}

const REGIONS = ['https://sentry.io', 'https://de.sentry.io', 'https://us.sentry.io']

function issueFrom(d, base) {
  if (!d || typeof d.id !== 'string' || typeof d.title !== 'string') return null
  let permalink = ''
  try {
    const u = new URL(d.permalink)
    // nur Links zu Sentry selbst (wie im Original: keine fremden Adressen anbieten)
    if (u.protocol === 'https:' && !u.username && (u.hostname === 'sentry.io' || u.hostname.endsWith('.sentry.io'))) permalink = u.href
  } catch {}
  return {
    id: d.id,
    shortId: String(d.shortId ?? d.id),
    title: d.title.slice(0, 180),
    culprit: String(d.culprit ?? '').slice(0, 500),
    level: String(d.level ?? ''),
    count: String(d.count ?? '0'),
    userCount: Number(d.userCount ?? 0),
    lastSeen: String(d.lastSeen ?? ''),
    permalink,
  }
}

let running = false
async function fetchIssues(quiet) {
  if (running) return
  running = true
  try {
    const s = await opencognit.settings.get()
    const base = REGIONS.includes(s.region) ? s.region : REGIONS[0]
    const org = String(s.organization || '').trim()
    if (!org || !/^[\w-]+$/.test(org) || !s.token) {
      if (!quiet) await opencognit.notify(T.missing, T.missingBody)
      return
    }
    const workspaces = await opencognit.workspaces.list()
    const want = String(s.workspace || '').trim().toLowerCase()
    const ws = want ? workspaces.find((w) => w.name.toLowerCase() === want) : workspaces[0]
    if (!ws) {
      if (!quiet) await opencognit.notify(T.noWorkspace)
      return
    }
    const params = new URLSearchParams({ query: String(s.query || 'is:unresolved'), statsPeriod: '14d', sort: 'date', limit: '25' })
    if (/^\d+$/.test(String(s.project || '').trim())) params.set('project', String(s.project).trim())
    const res = await opencognit.net.fetch(`${base}/api/0/organizations/${encodeURIComponent(org)}/issues/?${params}`, {
      headers: { authorization: `Bearer ${s.token}`, accept: 'application/json' },
    })
    if (res.status !== 200) {
      const msg = T.http[res.status] ?? T.other(res.status)
      await opencognit.log(msg)
      if (!quiet) await opencognit.notify(T.failed, msg)
      return
    }
    const list = JSON.parse(res.body)
    const seen = (await opencognit.storage.get('seen')) ?? {}
    let added = 0
    for (const raw of Array.isArray(list) ? list : []) {
      const i = issueFrom(raw, base)
      if (!i || seen[i.id]) continue
      const t = await opencognit.tasks.add(ws.id, `[${i.shortId}] ${i.title}`, T.notes(i))
      seen[i.id] = t.id
      added++
    }
    // nur die letzten 500 merken
    const keys = Object.keys(seen)
    for (const k of keys.slice(0, Math.max(0, keys.length - 500))) delete seen[k]
    await opencognit.storage.set('seen', seen)
    if (added || !quiet) await opencognit.notify(added ? T.added(added) : T.none)
  } catch (err) {
    await opencognit.log(String(err))
    if (!quiet) await opencognit.notify(T.failed, String(err))
  } finally {
    running = false
  }
}

let timer = null
async function schedule() {
  if (timer) clearInterval(timer)
  timer = null
  const every = Number(await opencognit.settings.get('every')) || 0
  if (every > 0) timer = setInterval(() => void fetchIssues(true), Math.max(5, every) * 60_000)
}

;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  await opencognit.commands.register('fetch', T.cmd, () => fetchIssues(false))
  opencognit.on('settings.changed', () => void schedule())
  await schedule()
})()
