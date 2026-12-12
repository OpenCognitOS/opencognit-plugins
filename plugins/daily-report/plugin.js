/// <reference path="../../types/opencognit.d.ts" />
// Daily report: finished today vs. still open, across all workspaces.

let T = null
const TEXT = {
  de: {
    cmd: 'Tagesbericht',
    title: (done, open) => `Heute ${done} erledigt, ${open} offen`,
    nothing: 'Heute noch nichts erledigt.',
    done: 'Erledigt',
    open: 'Offen',
    more: (n) => `… und ${n} weitere`,
  },
  en: {
    cmd: 'Daily report',
    title: (done, open) => `Today ${done} done, ${open} open`,
    nothing: 'Nothing finished yet today.',
    done: 'Done',
    open: 'Open',
    more: (n) => `… and ${n} more`,
  },
}

async function report() {
  const settings = await opencognit.settings.get()
  const max = Math.max(1, Math.min(20, Number(settings.list) || 5))
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const workspaces = await opencognit.workspaces.list()
  const name = Object.fromEntries(workspaces.map((w) => [w.id, w.name]))
  const tasks = await opencognit.tasks.list()
  const done = tasks.filter((t) => t.status === 'done' && t.updatedAt >= start.getTime())
  const open = tasks.filter((t) => t.status !== 'done')
  const lines = (list) => {
    const shown = list.slice(0, max).map((t) => `• ${t.title}${workspaces.length > 1 ? ` (${name[t.workspaceId] ?? '?'})` : ''}`)
    if (list.length > max) shown.push(T.more(list.length - max))
    return shown
  }
  const body = done.length ? [`${T.done}:`, ...lines(done), '', `${T.open}:`, ...lines(open)] : [T.nothing, '', `${T.open}:`, ...lines(open)]
  await opencognit.notify(T.title(done.length, open.length), body.join('\n'))
  await opencognit.log(T.title(done.length, open.length))
}

// Abendbericht: einmal am Tag zur eingestellten Zeit
async function tick() {
  const { at } = await opencognit.settings.get()
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(at || '').trim())
  if (!m) return
  const now = new Date()
  const today = now.toDateString()
  if (now.getHours() * 60 + now.getMinutes() < Number(m[1]) * 60 + Number(m[2])) return
  if ((await opencognit.storage.get('lastDay')) === today) return
  await opencognit.storage.set('lastDay', today)
  await report()
}

;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  await opencognit.commands.register('report', T.cmd, report)
  setInterval(() => void tick(), 60_000)
})()
