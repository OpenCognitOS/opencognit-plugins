// Renders the catalog previews: plugins/<id>/preview.png (English), 1600×1000.
// Run with Electron:  npx electron previews/render.cjs   (from a folder where electron is installed)
const path = require('path')
const fs = require('fs')
const { app, BrowserWindow } = require('electron')

const ROOT = path.join(__dirname, '..')
const IDS = process.argv.slice(2).filter((a) => !a.startsWith('-'))
const all = fs.readdirSync(path.join(ROOT, 'plugins')).filter((d) => fs.existsSync(path.join(ROOT, 'plugins', d, 'opencognit-plugin.json')))

app.disableHardwareAcceleration()
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1600, height: 1000, show: false, useContentSize: true, webPreferences: { offscreen: true } })
  for (const id of IDS.length ? IDS : all) {
    for (const lang of ['en']) {
      // Design-Plugins: Farben aus den Design-Dateien mitgeben (die Szene zeichnet daraus ein Mini-OpenCognit)
      const mf = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugins', id, 'opencognit-plugin.json'), 'utf8'))
      const themes = (mf.contributes?.themes ?? []).map((t) => ({ label: t.label.startsWith(mf.name + ' ') ? t.label.slice(mf.name.length + 1) : t.label, theme: JSON.parse(fs.readFileSync(path.join(ROOT, 'plugins', id, t.path), 'utf8')) }))
      const query = { id, lang }
      if (themes.length) query.themes = Buffer.from(JSON.stringify(themes)).toString('base64')
      await win.loadFile(path.join(__dirname, 'previews.html'), { query })
      for (let i = 0; i < 50 && win.webContents.getTitle() !== 'ready'; i++) await new Promise((r) => setTimeout(r, 100))
      await new Promise((r) => setTimeout(r, 300))
      const img = await win.webContents.capturePage({ x: 0, y: 0, width: 1600, height: 1000 })
      const file = path.join(ROOT, 'plugins', id, 'preview.png')
      fs.writeFileSync(file, img.resize({ width: 1600, height: 1000 }).toPNG())
      console.log('ok', path.relative(ROOT, file))
    }
  }
  app.quit()
})
