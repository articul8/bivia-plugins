// Pure engine argv/payload helpers; all `$` calls stay in hooks/register.ts (mod validator rule).

// Hooks write CLAUDE_PLUGIN_ROOT here so the mod discovers their data dir.
export const ROOT_FILE = 'plugin-root'

// Per-session root marker written by hooks under sessions/<safe-id>.root (matches session.Store.Path).
export function sessionRootFile(sessionID: string): string | undefined {
  const base = String(sessionID).replace(/^.*[\\/]/, '')
  const safe = base.replace(/[^A-Za-z0-9-]/g, '')
  return safe ? 'sessions/' + safe + '.root' : undefined
}

export function isWindowsPath(p: string): boolean {
  return /^[A-Za-z]:[\\/]|^\\\\/.test(String(p))
}

export function homeOf(windows: boolean, home: string | undefined, userProfile: string | undefined): string | undefined {
  return windows ? userProfile : home
}

export function configDirOf(configDir: string | undefined, home: string | undefined): string {
  return configDir || (home ?? '') + '/.claude'
}

function pluginId(name: string, marketplace: string): string {
  return (name + '@' + marketplace).replace(/[^A-Za-z0-9_-]/g, '-')
}

export function cacheMarketplace(root: string): string | undefined {
  return String(root).match(/[\\/]plugins[\\/]cache[\\/]([^\\/]+)[\\/]/)?.[1]
}

export function dataDirFrom(configDir: string | undefined, home: string | undefined, root: string, name: string): string {
  return configDirOf(configDir, home) + '/plugins/data/' + pluginId(name, cacheMarketplace(root) ?? 'inline')
}

export function sameRoot(a: string, b: string): boolean {
  const t = (s: string) => {
    const p = String(s).trim()
    return isWindowsPath(p) ? p.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase() : p.replace(/\/+$/, '')
  }
  return t(a) !== '' && t(a) === t(b)
}

// Windows runs the .exe directly since $.process.run does not invoke a shell.
export function engineCommand(root: string, windowsArch?: string): string[] {
  return windowsArch ? [root + '/libexec/bivia-windows-' + windowsArch + '.exe'] : ['/bin/sh', root + '/libexec/bivia']
}

export function windowsArchOf(processorArchitecture: string | undefined): 'arm64' | 'amd64' {
  return String(processorArchitecture).toUpperCase() === 'ARM64' ? 'arm64' : 'amd64'
}

export function engineArgv(command: string[], dataDir: string, args: string[]): string[] {
  return [...command, '--home', dataDir, ...args]
}

export function recordsArgs(session: string, cursor: string): string[] {
  return cursor ? ['records', '--session', session, '--since', cursor] : ['records', '--session', session]
}

export const ENGINE_TIMEOUT_MS = 5000
export const COMMAND_TIMEOUT_MS = 30000
export const COMMAND_NO_ANSWER = 'Did not answer. Try again, or restart Claude Code.'
export const DECIDE_TIMEOUT_MS = 8000

const CAPABILITIES = ['mod.step_usage', 'mod.step_answer', 'mod.ui_band', 'mod.ui_render']

export type Session = { id: string; agent_id?: string; prompt_id?: string; cwd?: string }
export type Message = { role: string; text: string }

export function event(kind: string, session: Session, ccVersion: string, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    v: 1, kind, session: { cwd: '', ...session },
    host: { adapter: 'mod', cc_version: ccVersion || undefined, capabilities: CAPABILITIES },
    ...extra,
  })
}

export type Outcome = { action: string; text?: string; display?: string }
export function outcome(stdout: string): Outcome | undefined {
  try {
    const o = JSON.parse(stdout)
    return o && typeof o.action === 'string' ? o : undefined
  } catch {
    return undefined
  }
}

export function keyEnv(options: Record<string, unknown> | undefined): Record<string, string> {
  const env: Record<string, string> = {}
  const key = options?.api_key
  if (typeof key === 'string' && key) env.CLAUDE_PLUGIN_OPTION_API_KEY = key
  return env
}

export function versionOf(v: unknown): string {
  if (typeof v === 'string') return v
  const s = (v as { version?: unknown } | undefined)?.version
  return typeof s === 'string' ? s : ''
}

export function commandPayload(session: string, cwd: string, command: string, args: string): string {
  let commandName = command
  let commandArgs = args
  let prompt = ('/' + command + ' ' + args).trim()
  if (command === 'bivia' || command === 'bivia:bivia') {
    const trimmed = args.trim()
    prompt = ('/bivia ' + trimmed).trim()
    if (trimmed === '') {
      commandName = 'bivia:status'
      commandArgs = ''
    } else {
      const sp = trimmed.search(/\s/)
      const first = sp === -1 ? trimmed : trimmed.slice(0, sp)
      const rest = sp === -1 ? '' : trimmed.slice(sp).trim()
      commandName = 'bivia:' + first.toLowerCase()
      commandArgs = rest
    }
  }
  return JSON.stringify({
    hook_event_name: 'UserPromptExpansion', session_id: session, cwd, expansion_type: 'slash_command',
    command_name: commandName, command_args: commandArgs, command_source: 'plugin', prompt,
  })
}

export function commandEnv(root: string, options: Record<string, unknown> | undefined, surface = 'terminal'): Record<string, string> {
  return { CLAUDE_PLUGIN_ROOT: root, BIVIA_SURFACE: surface || 'terminal', ...keyEnv(options) }
}

// Strips leading "[Bivia] " / "Bivia: " so CommandOutput can rewrite Claude Code's "bivia: " prefix cleanly.
export function commandText(stdout: string): string | undefined {
  try {
    const o = JSON.parse(stdout)
    return o && o.decision === 'block' && typeof o.reason === 'string'
      ? o.reason.replace(/^(?:\[Bivia\]|Bivia:)\s*/, '')
      : undefined
  } catch {
    return undefined
  }
}
