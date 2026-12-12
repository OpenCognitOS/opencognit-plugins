/// <reference path="../../types/opencognit.d.ts" />
// Pomodoro — ported from orca-pomodoro by Arnaud Rinquin (MIT, see LICENSE-ORIGINAL).
// Same phase logic; OpenCognit has no status bar for plugins yet, so state is shown via commands and notifications.

let T = null
const TEXT = {
  de: {
    label: { work: 'Fokus', break: 'Pause', longBreak: 'Lange Pause' },
    toggle: 'Pomodoro: Start/Pause',
    skip: 'Pomodoro: Phase überspringen',
    reset: 'Pomodoro: Zurücksetzen',
    status: 'Pomodoro: Wie lange noch?',
    started: (l, t) => `${l} läuft — noch ${t}`,
    paused: (l, t) => `${l} pausiert — noch ${t}`,
    workDone: 'Fokus-Runde geschafft',
    breakDone: 'Pause vorbei',
    next: (l, m, auto) => `Jetzt: ${l} (${m} min)${auto ? '' : ' — mit „Pomodoro: Start/Pause“ starten'}`,
    today: (n) => `${n} Runden heute`,
    resetDone: 'Zurückgesetzt',
  },
  en: {
    label: { work: 'Focus', break: 'Break', longBreak: 'Long break' },
    toggle: 'Pomodoro: start/pause',
    skip: 'Pomodoro: skip phase',
    reset: 'Pomodoro: reset',
    status: 'Pomodoro: time left?',
    started: (l, t) => `${l} running — ${t} left`,
    paused: (l, t) => `${l} paused — ${t} left`,
    workDone: 'Focus round done',
    breakDone: 'Break over',
    next: (l, m, auto) => `Next: ${l} (${m} min)${auto ? '' : ' — start it with “Pomodoro: start/pause”'}`,
    today: (n) => `${n} rounds today`,
    resetDone: 'Reset',
  },
}

const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

let config = { workMinutes: 25, breakMinutes: 5, longBreakMinutes: 15, longBreakEvery: 4, autoStart: false }
let state = { phase: 'work', running: false, endsAt: null, remainingMs: 25 * 60_000, completed: 0 }

const duration = (phase) => Math.max(1, Number(phase === 'work' ? config.workMinutes : phase === 'break' ? config.breakMinutes : config.longBreakMinutes) || 1) * 60_000
const remaining = () => (state.running && state.endsAt ? state.endsAt - Date.now() : state.remainingMs)
const save = () => opencognit.storage.set('state', state)
const nextPhase = () => (state.phase !== 'work' ? 'work' : state.completed % Math.max(1, Number(config.longBreakEvery) || 4) === 0 ? 'longBreak' : 'break')

function enter(phase, run) {
  const ms = duration(phase)
  state = { ...state, phase, running: run, remainingMs: ms, endsAt: run ? Date.now() + ms : null }
  void save()
}

function finish() {
  const ended = state.phase
  if (ended === 'work') state.completed += 1
  const next = nextPhase()
  void opencognit.notify(ended === 'work' ? T.workDone : T.breakDone, `${T.next(T.label[next], duration(next) / 60_000, config.autoStart)}\n${T.today(state.completed)}`)
  enter(next, !!config.autoStart)
}

async function loadConfig() {
  config = { ...config, ...(await opencognit.settings.get()) }
}

;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  await loadConfig()
  const stored = await opencognit.storage.get('state')
  const today = new Date().toDateString()
  if (stored) state = stored
  else state.remainingMs = duration('work')
  if ((await opencognit.storage.get('day')) !== today) {
    state.completed = 0
    await opencognit.storage.set('day', today)
  }

  await opencognit.commands.register('toggle', T.toggle, () => {
    state = state.running ? { ...state, running: false, remainingMs: remaining(), endsAt: null } : { ...state, running: true, endsAt: Date.now() + state.remainingMs }
    void save()
    void opencognit.notify((state.running ? T.started : T.paused)(T.label[state.phase], fmt(remaining())))
  })
  await opencognit.commands.register('skip', T.skip, () => {
    if (state.phase === 'work') state.completed += 1
    enter(nextPhase(), state.running)
    void opencognit.notify(T.next(T.label[state.phase], duration(state.phase) / 60_000, state.running))
  })
  await opencognit.commands.register('reset', T.reset, () => {
    state = { ...state, completed: 0 }
    enter('work', false)
    void opencognit.notify(T.resetDone)
  })
  await opencognit.commands.register('status', T.status, () => {
    void opencognit.notify((state.running ? T.started : T.paused)(T.label[state.phase], fmt(remaining())), T.today(state.completed))
  })

  opencognit.on('settings.changed', () => {
    void loadConfig().then(() => {
      if (!state.running) state.remainingMs = duration(state.phase)
    })
  })
  setInterval(() => {
    if (state.running && remaining() <= 0) finish()
  }, 1000)
})()
