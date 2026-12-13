// Types for the global `opencognit` object inside a plugin (alpha).
// Reference this file in your editor: /// <reference path="./opencognit.d.ts" />

type OcEvent = 'session.done' | 'session.question' | 'task.done'

interface OcSessionEvent { sessionId: string; label: string; workspaceId: string | null; question?: string }
interface OcTaskEvent { id: string; workspaceId: string; title: string }
interface OcTask { id: string; workspaceId: string; title: string; notes: string; status: 'todo' | 'doing' | 'review' | 'done'; createdAt: number; updatedAt: number }
type OcSettingValue = string | number | boolean | null
interface OcSession { id: string; label: string; workspaceId: string; cli: string; state: string | null }
interface OcResponse { status: number; headers: Record<string, string>; body: string }
interface OcPanelContext { workspaceId: string | null; workspaceName: string | null; locale: string }

declare const opencognit: {
  on(event: 'session.done' | 'session.question', handler: (e: OcSessionEvent) => void): () => void
  on(event: 'task.done', handler: (e: OcTaskEvent) => void): () => void
  on(event: 'settings.changed', handler: () => void): () => void
  // panel ⇄ background of the same plugin; in the background, panel is the sender's panel id
  on(event: 'panel.message', handler: (e: { panel: string; data: unknown }) => void): () => void
  on(event: 'panel.opened' | 'panel.closed', handler: (e: { panel: string }) => void): () => void
  // inside a panel: the active workspace changed
  on(event: 'context', handler: (e: OcPanelContext) => void): () => void
  panel: {
    // in a panel: to the background; in the background: to all open panels (or only `panel`). JSON, max. 64 KB
    post(data: unknown, panel?: string): Promise<boolean>
    // in a panel: active workspace (null until the app sent it; listen to 'context')
    context(): OcPanelContext | null
  }
  locale(): Promise<'de' | 'en'>
  // only within 10 s after the user ran one of your commands or clicked/typed in your panel
  clipboard: { write(text: string): Promise<true> }
  // a `host` setting returns the confirmed origin (e.g. https://gitlab.example.com) or null
  settings: { get(): Promise<Record<string, OcSettingValue>>; get(key: string): Promise<OcSettingValue> }
  commands: { register(id: string, title: string, run: () => unknown): Promise<true> }
  notify(title: string, body?: string): Promise<true>
  log(...parts: unknown[]): Promise<true>
  storage: { get<T = unknown>(key: string): Promise<T | null>; set(key: string, value: unknown): Promise<true> }
  secrets: { get(name: string): Promise<string | null>; set(name: string, value: string | null): Promise<true> }
  net: { fetch(url: string, init?: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; headers?: Record<string, string>; body?: string }): Promise<OcResponse> }
  workspaces: { list(): Promise<{ id: string; name: string }[]> }
  tasks: {
    list(workspaceId?: string): Promise<OcTask[]>
    add(workspaceId: string, title: string, notes?: string): Promise<{ id: string }>
    update(id: string, patch: { title?: string; notes?: string; status?: OcTask['status'] }): Promise<{ id: string; status: string }>
  }
  sessions: { list(): Promise<OcSession[]>; send(sessionId: string, text: string): Promise<'sent' | 'queued'> }
}
