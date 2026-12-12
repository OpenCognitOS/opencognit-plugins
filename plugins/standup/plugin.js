/// <reference path="../../types/opencognit.d.ts" />
// Standup: done since the last workday, in progress, next — from the board, copied to the clipboard.
let T = null
const TEXT = {
  de: { cmd: 'Standup-Text kopieren', done: 'Erledigt', doing: 'In Arbeit', next: 'Als Nächstes', nothing: '—', copied: 'Standup-Text kopiert', body: (a, b) => `${a} erledigt · ${b} in Arbeit` },
  en: { cmd: 'Copy standup text', done: 'Done', doing: 'In progress', next: 'Next', nothing: '—', copied: 'Standup text copied', body: (a, b) => `${a} done · ${b} in progress` },
}
// Beginn des letzten Arbeitstags (montags: Freitag)
function since() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  const back = d.getDay() === 1 ? 3 : d.getDay() === 0 ? 2 : 1
  d.setDate(d.getDate() - back)
  return d.getTime()
}
function render(format, groups) {
  const head = (h) => (format === 'markdown' ? `### ${h}` : format === 'slack' ? `*${h}*` : `${h}:`)
  return groups
    .map(([h, items]) => [head(h), ...(items.length ? items.map((t) => `• ${t}`) : [T.nothing])].join('\n'))
    .join('\n\n')
}
async function standup() {
  const s = await opencognit.settings.get()
  const tasks = await opencognit.tasks.list()
  const from = since()
  const done = tasks.filter((t) => t.status === 'done' && t.updatedAt >= from).map((t) => t.title)
  const doing = tasks.filter((t) => t.status === 'doing' || t.status === 'review').map((t) => t.title)
  const next = tasks.filter((t) => t.status === 'todo').slice(0, Math.max(0, Number(s.next) || 3)).map((t) => t.title)
  const text = render(s.format, [[T.done, done], [T.doing, doing], [T.next, next]])
  await opencognit.clipboard.write(text)
  await opencognit.notify(T.copied, T.body(done.length, doing.length))
}
;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  await opencognit.commands.register('copy', T.cmd, standup)
})()
