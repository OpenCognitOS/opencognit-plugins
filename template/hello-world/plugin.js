/// <reference path="../../types/opencognit.d.ts" />

opencognit.commands.register('hello', 'Say hello', () => opencognit.notify('Hello from the plugin'))

opencognit.on('session.done', (e) => opencognit.log(`${e.label} is done`))
