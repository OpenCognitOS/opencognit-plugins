/// <reference path="../../types/opencognit.d.ts" />
// Weekly report: per workspace, finished this week and in progress — Markdown to the clipboard.
let T = null
const TEXT = {
  de: { cmd: 'Wochenbericht kopieren', title: (d) => `Wochenbericht ab ${d}`, done: 'Erledigt', doing: 'In Arbeit', copied: 'Wochenbericht kopiert', body: (n, w) => `${n} erledigt in ${w} Workspace(s)`, empty: 'Diese Woche noch nichts erledigt.' },
  en: { cmd: 'Copy weekly report', title: (d) => `Weekly report from ${d}`, done: 'Done', doing: 'In progress', copied: 'Weekly report copied', body: (n, w) => `${n} done in ${w} workspace(s)`, empty: 'Nothing finished this week yet.' },
}
async function report() {
  const start = Number(await opencognit.settings.get('weekStart')) === 0 ? 0 : 1
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() - start + 7) % 7))
  const from = d.getTime()
  const lang = await opencognit.locale()
  const workspaces = await opencognit.workspaces.list()
  const tasks = await opencognit.tasks.list()
  const lines = [`## ${T.title(d.toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-US', { day: 'numeric', month: 'long' }))}`]
  let total = 0
  let used = 0
  for (const w of workspaces) {
    const mine = tasks.filter((t) => t.workspaceId === w.id)
    const done = mine.filter((t) => t.status === 'done' && t.updatedAt >= from)
    const doing = mine.filter((t) => t.status === 'doing' || t.status === 'review')
    if (!done.length && !doing.length) continue
    used++
    total += done.length
    lines.push('', `### ${w.name}`)
    if (done.length) lines.push(`**${T.done} (${done.length})**`, ...done.map((t) => `- ${t.title}`))
    if (doing.length) lines.push(`**${T.doing} (${doing.length})**`, ...doing.map((t) => `- ${t.title}`))
  }
  if (!used) lines.push('', T.empty)
  await opencognit.clipboard.write(lines.join('\n'))
  await opencognit.notify(T.copied, T.body(total, used))
}
;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  await opencognit.commands.register('copy', T.cmd, report)
})()
