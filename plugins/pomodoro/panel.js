/// <reference path="../../types/opencognit.d.ts" />
// Pomodoro-Panel: zeigt den Zustand aus dem Hintergrund (plugin.js), die Knöpfe schicken nur Wünsche dorthin.
const TEXT = {
  de: { label: { work: 'Fokus', break: 'Kurze Pause', longBreak: 'Lange Pause' }, start: 'Start', pause: 'Pause', skip: 'Überspringen', reset: 'Zurücksetzen', round: (n, m) => `Runde ${n} von ${m}`, paused: 'pausiert', today: 'Heute geschafft', rounds: (n, min) => `${n} ${n === 1 ? 'Runde' : 'Runden'} · ${min}` },
  en: { label: { work: 'Focus', break: 'Short break', longBreak: 'Long break' }, start: 'Start', pause: 'Pause', skip: 'Skip', reset: 'Reset', round: (n, m) => `Round ${n} of ${m}`, paused: 'paused', today: 'Done today', rounds: (n, min) => `${n} ${n === 1 ? 'round' : 'rounds'} · ${min}` },
}
let T = TEXT.en
const $ = (id) => document.getElementById(id)
const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
const dur = (ms) => {
  const m = Math.round(ms / 60000)
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`
}

function render(s) {
  $('time').textContent = fmt(s.remainingMs)
  const round = (s.completed % s.every) + (s.phase === 'work' ? 1 : 0) || s.every
  $('phase').textContent = `${T.label[s.phase]}${s.phase === 'work' ? ` · ${T.round(round, s.every)}` : ''}${s.running ? '' : ` · ${T.paused}`}`
  $('ring').style.setProperty('--p', String(Math.round((1 - s.remainingMs / s.totalMs) * 1000) / 10))
  $('ring').classList.toggle('break', s.phase !== 'work')
  $('dots').innerHTML = Array.from({ length: s.every }, (_, i) => `<i class="${i < s.completed % s.every || (s.completed && s.completed % s.every === 0 && s.phase !== 'work') ? 'f' : ''}"></i>`).join('')
  $('toggle').textContent = s.running ? T.pause : T.start
  $('list').innerHTML = [
    [T.label.work, dur(s.durations.work)],
    [T.label.break, dur(s.durations.break)],
    [T.label.longBreak, dur(s.durations.longBreak)],
    [T.today, T.rounds(s.completed, dur(s.completed * s.durations.work))],
  ].map(([a, b]) => `<div class="li"><span>${a}</span><span>${b}</span></div>`).join('')
}

for (const action of ['toggle', 'skip', 'reset']) $(action).addEventListener('click', () => void opencognit.panel.post({ action }))

;(async () => {
  T = TEXT[(await opencognit.locale()) === 'de' ? 'de' : 'en']
  $('toggle').textContent = T.start
  $('skip').textContent = T.skip
  $('reset').textContent = T.reset
  opencognit.on('panel.message', (e) => e && e.data && render(e.data))
  await opencognit.panel.post({ action: 'get' })
})()
