/// <reference path="../../types/opencognit.d.ts" />
// Pomodoro — ported from orca-pomodoro by Arnaud Rinquin (MIT, see LICENSE-ORIGINAL).
// Same phase logic; the state shows in the plugin's panel (panel.html), plus commands and notifications.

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
const save = () => {
  broadcast()
  return opencognit.storage.set('state', state)
}
// Panel: Zustand bei jeder Änderung und jede Sekunde, solange eines offen ist
let openPanels = 0
const snapshot = () => ({ phase: state.phase, running: state.running, remainingMs: Math.max(0, remaining()), totalMs: duration(state.phase), completed: state.completed, every: Math.max(1, Number(config.longBreakEvery) || 4), durations: { work: duration('work'), break: duration('break'), longBreak: duration('longBreak') } })
const broadcast = () => {
  if (openPanels > 0) void opencognit.panel.post(snapshot())
}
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

  const toggle = () => {
    state = state.running ? { ...state, running: false, remainingMs: remaining(), endsAt: null } : { ...state, running: true, endsAt: Date.now() + state.remainingMs }
    void save()
  }
  const skip = () => {
    if (state.phase === 'work') state.completed += 1
    enter(nextPhase(), state.running)
  }
  const reset = () => {
    state = { ...state, completed: 0 }
    enter('work', false)
  }
  await opencognit.commands.register('toggle', T.toggle, () => {
    toggle()
    void opencognit.notify((state.running ? T.started : T.paused)(T.label[state.phase], fmt(remaining())))
  })
  await opencognit.commands.register('skip', T.skip, () => {
    skip()
    void opencognit.notify(T.next(T.label[state.phase], duration(state.phase) / 60_000, state.running))
  })
  await opencognit.commands.register('reset', T.reset, () => {
    reset()
    void opencognit.notify(T.resetDone)
  })
  // Knöpfe im Panel (ohne Meldung — man sieht es ja)
  opencognit.on('panel.opened', () => {
    openPanels += 1
    broadcast()
  })
  opencognit.on('panel.closed', () => {
    openPanels = Math.max(0, openPanels - 1)
  })
  opencognit.on('panel.message', (e) => {
    const action = e && e.data && e.data.action
    if (action === 'toggle') toggle()
    else if (action === 'skip') skip()
    else if (action === 'reset') reset()
    else if (action === 'get') {
      openPanels = Math.max(openPanels, 1)
      broadcast()
    }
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
    else if (state.running) broadcast()
  }, 1000)
})()
