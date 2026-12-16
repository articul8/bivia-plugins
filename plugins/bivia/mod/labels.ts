// In-memory card labels/targets; never persisted or sent to the engine. All shown text is secret-masked.

import type { Rec } from '../cards/types.ts'

const MAX = 40
const TARGET_MAX = 60
const MASK = '***'

// Intentionally broader than Go redact.SecretName; parity verified via tests/testdata/secrets.ts.
const SECRET_NAME = /pass|pwd|secret|token|key|auth(?!ors?$)|cred|private|cookie|session|signature/i
const TOKEN = /(?<![A-Za-z0-9_])(?:sk-[\w-]{8,}|[sr]k_(?:live|test)_[A-Za-z0-9]{6,}|whsec_[A-Za-z0-9]{8,}|gh[pousr]_\w{8,}|github_pat_\w{8,}|xox[a-z]-[A-Za-z0-9-]{6,}|A(?:KIA|SIA|BIA|CCA)[0-9A-Z]{8,}|AIza[\w-]{8,}|ya29\.[\w-]{8,}|eyJ[\w-]{4,}\.[\w.-]*|ory_[a-z]{2,8}_[\w.-]{8,})/g
// Bounded quantifiers keep regex time linear; valueEnd extends past the cap to mask the full value.
const NAMED = /([A-Za-z_][\w.-]{0,63})(\\?["']?[ \t]*(?::=|=>|[:=])[ \t]*)(\\?"[^"\\\n]{0,64}(?:\\?")?|\\?'[^'\\\n]{0,64}(?:\\?')?|[^\s"'\\,;&{}[\]()<>]{1,64})/g
const FLAG = /(^|[\s"'(;&|`])(--?[A-Za-z][\w-]{0,63})([ \t]+)(\\?"[^"\\\n]{0,64}(?:\\?")?|\\?'[^'\\\n]{0,64}(?:\\?')?|[^\s"'\\,;&{}[\]()<>-][^\s"'\\,;&{}[\]()<>]{0,63})/g
const VALUE_REST = /[^\s"'\\,;&{}[\]()<>]*/y
const QUOTED_REST: Record<string, RegExp> = { '"': /[^"\\\n]*(?:\\?")?/y, "'": /[^'\\\n]*(?:\\?')?/y }
const WRAP = /^\\?["']/

function masked(v: string): string {
  const q = WRAP.exec(v)?.[0] ?? ''
  return q + MASK + q
}

function shownValue(v: string): boolean {
  const u = v.replace(WRAP, '').replace(/\\?["']$/, '')
  return u.length < 4 || /^(?:\$|\*\*\*)/.test(u)
}

function valueEnd(s: string, v: string, to: number): number {
  const q = WRAP.exec(v)?.[0]
  if (q && v.length > q.length && v.endsWith(q[q.length - 1])) return to
  const rest = q ? QUOTED_REST[q[q.length - 1]] : VALUE_REST
  rest.lastIndex = to
  rest.exec(s)
  return rest.lastIndex
}

function maskValues(s: string, re: RegExp, nameGroup: number): string {
  let out = ''
  let last = 0
  re.lastIndex = 0
  for (let m = re.exec(s); m; m = re.exec(s)) {
    const v = m[m.length - 1]
    const from = m.index + m[0].length - v.length
    if (SECRET_NAME.test(m[nameGroup]) && !shownValue(v)) {
      out += s.slice(last, from) + masked(v)
      last = valueEnd(s, v, re.lastIndex)
      re.lastIndex = last
    } else {
      re.lastIndex = from
    }
  }
  return out + s.slice(last)
}

const PEM_END = /^-----END [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----/
const KEY_LINE = /^[A-Za-z0-9+/=]{16,}\r?$/

function maskKeys(s: string): string {
  if (!s.includes('PRIVATE KEY')) return s
  const t = s.replace(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----|$)/g, MASK)
  const lines = t.split('\n')
  const out: string[] = []
  for (const l of lines) {
    if (PEM_END.test(l) && out.length && KEY_LINE.test(out[out.length - 1])) {
      while (out.length && KEY_LINE.test(out[out.length - 1])) out.pop()
      out.push(MASK + l.replace(PEM_END, ''))
    } else {
      out.push(l)
    }
  }
  return out.join('\n')
}

export function maskSecrets(text: string): string {
  const s = maskKeys(text)
    .replace(TOKEN, MASK)
    .replace(/([a-z][a-z0-9+.-]{0,31}:\/\/[^/\s@:]*:)[^/\s]+@/gi, '$1' + MASK + '@')
    .replace(/(hooks\.slack\.com\/services\/)[^\s"']+/gi, '$1' + MASK)
    .replace(/\b(Bearer|Authorization\\?["']?[ \t]*[:=][ \t]*\\?["']?Basic)[ \t]+[^\s"'\\]+/gi, '$1 ' + MASK)
    .replace(/((?:^|[\s"'(;&|`])(?:-u|--user)(?:=|[ \t]*)[^\s"':]+:)[^\s"'|;&]+/g, '$1' + MASK)
    .replace(/\b(mysql\w*|mariadb\w*|sshpass)\b([^|;&\n]*)/g, (_, prog: string, rest: string) =>
      prog + rest.replace(prog === 'sshpass' ? /(\s-p[ \t]*)[^\s|;&]+/g : /(\s-p)[^\s|;&]+/g, '$1' + MASK))
  return maskValues(maskValues(s, NAMED, 1), FLAG, 2)
}

function clip(s: string, max = MAX): string {
  return cut(s.split('\n')[0].trim(), s.trim().includes('\n'), max)
}

function cut(line: string, more: boolean, max: number): string {
  return line.length > max || more ? line.slice(0, max).trimEnd() + ' …' : line
}

function foldQuotes(line: string): string {
  let out = ''
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '\\') {
      out += line.slice(i, i + 2)
      i++
    } else if (c === '"' || c === "'") {
      let j = i + 1
      while (j < line.length && line[j] !== c) j += c === '"' && line[j] === '\\' ? 2 : 1
      out += j === i + 1 ? c + c : c + '…' + (j < line.length ? c : '')
      i = j
    } else {
      out += c
    }
  }
  return out
}

function shellLine(cmd: string, max: number): string {
  return shownLine(cmd, max, foldQuotes)
}

// Mask up to 4*max (+1024 to next whitespace) before clipping so secrets straddling max are fully masked.
function shownLine(text: string, max: number, fold: (s: string) => string = s => s): string {
  const t = text.trim()
  const nl = t.indexOf('\n')
  let line = (nl < 0 ? t : t.slice(0, nl)).trim()
  const end = 4 * max
  const long = line.length > end
  if (long) {
    const sp = line.slice(end, end + 1024).search(/\s/)
    line = line.slice(0, sp < 0 ? end + 1024 : end + sp)
  }
  line = KEY_LINE.test(line) && t.includes('PRIVATE KEY') ? MASK : fold(maskSecrets(line))
  return cut(line, nl >= 0 || long, max)
}

function base(p: string): string {
  return p.replace(/\/+$/, '').split('/').pop() ?? p
}

function fieldStr(e: Record<string, unknown>, k: string): string | undefined {
  if (typeof e[k] === 'string' && e[k]) return e[k] as string
  const inp = e.input
  if (inp && typeof inp === 'object' && typeof (inp as Record<string, unknown>)[k] === 'string' && (inp as Record<string, unknown>)[k]) {
    return (inp as Record<string, unknown>)[k] as string
  }
  return undefined
}

export function toolLabel(e: Record<string, unknown>): string {
  const tool = String(e.tool ?? 'tool')
  const path = fieldStr(e, 'file_path') ?? fieldStr(e, 'notebook_path') ?? fieldStr(e, 'path')
  const cmd = fieldStr(e, 'command')
  const url = fieldStr(e, 'url')
  const what = cmd ? shellLine(cmd, MAX) : path ? base(path) : fieldStr(e, 'pattern') ? shownLine(fieldStr(e, 'pattern')!, MAX) : url ? shownLine(url, MAX) : fieldStr(e, 'skill') ? clip(fieldStr(e, 'skill')!) : undefined
  return what ? tool + ': ' + what : tool
}

export type ToolTarget = { text: string; replaces: boolean }

export function toolTarget(e: Record<string, unknown>): ToolTarget | undefined {
  const tool = String(e.tool ?? '')
  if (tool === 'Bash') {
    const cmd = fieldStr(e, 'command')
    return cmd ? { text: shellLine(cmd, TARGET_MAX), replaces: true } : undefined
  }
  if (tool === 'Write' || tool === 'Edit' || tool === 'NotebookEdit' || tool === 'Read') {
    const path = fieldStr(e, 'file_path') ?? fieldStr(e, 'notebook_path') ?? fieldStr(e, 'path')
    return path ? { text: tool + ': ' + base(path), replaces: false } : undefined
  }
  return undefined
}

export function promptTarget(text: unknown): string | undefined {
  if (typeof text !== 'string' || !text.trim()) return undefined
  const s = shownLine(text, TARGET_MAX)
  if (!s) return undefined
  return (s.startsWith('"') && s.endsWith('"')) ? s : '"' + s + '"'
}

export function labelled(
  r: Rec,
  labelOf: (id: string) => string | undefined,
  targetOf?: (id: string) => ToolTarget | undefined,
  fallbackTarget?: string,
): Rec {
  let changed = false
  let evidence = r.evidence
  if (r.evidence?.length) {
    evidence = r.evidence.map(ev => {
      const m = /^tool_use:(.+)$/.exec(String(ev.source ?? ''))
      const l = m && !ev.label ? labelOf(m[1]) : undefined
      if (!l) return ev
      changed = true
      return { ...ev, label: ev.span ? l + ' (' + ev.span + ')' : l }
    })
  }
  let target = r.target
  const memTarget = r.tool_use_id && targetOf ? targetOf(r.tool_use_id) : undefined
  if (memTarget) {
    if ((memTarget.replaces || !target) && target !== memTarget.text) {
      target = memTarget.text
      changed = true
    }
  } else if (!target && fallbackTarget) {
    target = fallbackTarget
    changed = true
  }
  return changed ? { ...r, ...(evidence ? { evidence } : {}), ...(target !== undefined ? { target } : {}) } : r
}
