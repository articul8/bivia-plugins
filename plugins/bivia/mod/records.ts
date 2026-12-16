import { MODES, type Mode, type Rec } from '../cards/types.ts'
import { digest } from './digest.ts'

type Totals = { saved?: string; trimmed?: string; decidePaused: boolean }

function compactTokens(n: number): string {
  if (n >= 1_000_000) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1_000) return (n / 1e3).toFixed(1) + 'k'
  return String(Math.round(n))
}

function totalsOf(t: unknown): Totals | undefined {
  if (!t || typeof t !== 'object') return undefined
  const o = t as Record<string, unknown>
  const trimmedTok = typeof o.trimmed_tokens === 'number' && Number.isFinite(o.trimmed_tokens) && o.trimmed_tokens > 0 ? compactTokens(o.trimmed_tokens) : undefined
  return {
    saved: typeof o.saved === 'string' && o.saved ? o.saved : undefined,
    trimmed: trimmedTok,
    decidePaused: o.decide_paused === true,
  }
}

type Site = 'UserMessage' | 'ToolUse' | 'ToolResult'
const PROMPT_CHECKS = ['decide', 'guide', 'answer']
const AFTER_RUN = 'annotated_after_run'
const skillCheck = (r: Rec) => r.check === 'injection' && r.target === 'Skill'

function atSite(site: Site, r: Rec): boolean {
  switch (site) {
    case 'UserMessage':
      // Solo answers render inline as assistant replies, not as UserMessage cards.
      return PROMPT_CHECKS.includes(r.check) && r.action_taken !== 'served'
    case 'ToolUse':
      return (r.check === 'risky_action' && r.action_taken !== AFTER_RUN) || skillCheck(r)
    case 'ToolResult':
      return (r.check === 'injection' && !skillCheck(r)) || (r.check === 'risky_action' && r.action_taken === AFTER_RUN) || r.check === 'focus' || r.check === 'vision'
  }
  return false
}

export class Records {
  mode: Mode = 'cards'
  assist: boolean | undefined
  warnings: string[] = []
  decide = false
  totals: Totals | undefined
  cursor = ''
  private byId = new Map<string, Rec>()
  private asking = new Set<string>()

  apply(stdout: string): boolean {
    let reply: { ui?: string; assist?: boolean; warnings?: string[]; decide?: boolean; totals?: unknown; cursor?: string; records?: Rec[] }
    try {
      reply = JSON.parse(stdout)
    } catch {
      return false
    }
    if (!reply || typeof reply !== 'object') return false
    let changed = false
    const mode = MODES.find(m => m === reply.ui)
    if (mode) {
      changed = mode !== this.mode
      this.mode = mode
    }
    const assist = reply.assist === true
    const warnings = Array.isArray(reply.warnings) ? reply.warnings.filter(w => typeof w === 'string') : []
    if (assist !== this.assist || warnings.join('\n') !== this.warnings.join('\n')) changed = true
    this.assist = assist
    this.warnings = warnings
    const decide = reply.decide === true
    if (decide !== this.decide) changed = true
    this.decide = decide
    const totals = totalsOf(reply.totals)
    if (JSON.stringify(totals) !== JSON.stringify(this.totals)) changed = true
    this.totals = totals
    if (typeof reply.cursor === 'string') this.cursor = reply.cursor
    for (const r of Array.isArray(reply.records) ? reply.records : []) {
      if (!r || !r.id) continue
      this.byId.set(r.id, r)
      changed = true
    }
    return changed
  }

  // Only infer denial when records were refreshed after the call, since PostToolUseFailure logs allowed.
  settleToolCall(toolUseId: string, ran: boolean, fresh: boolean): boolean {
    if (!toolUseId) return false
    let changed = this.asking.delete(toolUseId)
    if (!ran && !fresh) return changed
    const user_outcome = ran ? 'allowed' : 'rejected_or_cancelled'
    const chip = ran ? 'allowed by you' : 'denied by you'
    for (const [id, r] of this.byId) {
      if (r.tool_use_id === toolUseId && r.action_taken === 'asked' && !r.user_outcome) {
        this.byId.set(id, { ...r, user_outcome, chip })
        changed = true
      }
    }
    return changed
  }

  all(): Rec[] {
    return [...this.byId.values()]
  }

  askText(toolUseId: string): string | undefined {
    let text: string | undefined
    for (const r of this.byId.values()) {
      if (r.tool_use_id === toolUseId && r.action_taken === 'asked' && !r.user_outcome && r.ask_text) text = r.ask_text
    }
    return text
  }

  showAsk(toolUseId: string): boolean {
    if (!toolUseId || this.asking.has(toolUseId)) return false
    this.asking.add(toolUseId)
    return true
  }

  private view(r: Rec): Rec {
    return r.action_taken === 'asked' && !r.user_outcome && this.asking.has(String(r.tool_use_id)) ? { ...r, asking: true } : r
  }

  forTool(site: Site, toolUseId: unknown): Rec[] {
    if (!toolUseId) return []
    return this.all().filter(r => r.tool_use_id === toolUseId && atSite(site, r)).map(r => this.view(r))
  }

  forGroup(toolUseIds: unknown[]): Rec[] {
    const all = this.all()
    return toolUseIds.filter(Boolean).flatMap(id => all.filter(r => r.tool_use_id === id && r.foreground && r.status !== 'pending' &&
      (atSite('ToolUse', r) || atSite('ToolResult', r))).map(r => this.view(r)))
  }

  forText(site: Site, text: unknown): Rec[] {
    const d = digest(text)
    return this.all().filter(r => r.subject_digest === d && atSite(site, r))
  }

  bandData() {
    return {
      off: this.assist === false,
      on: this.assist === true,
      warnings: this.warnings,
      paused: this.totals?.decidePaused === true,
      solo: this.decide,
      saved: this.totals?.saved,
      trimmed: this.totals?.trimmed,
    }
  }
}

export function toolAnswered(out: unknown): boolean {
  if (!out || typeof out !== 'object') return false
  const o = out as { deny?: unknown; isError?: unknown }
  return !o.isError && typeof o.deny !== 'string'
}

// Terminal dialogs only show hook reasons for Bash without allowed_domains; Desktop always shows them.
export function dialogShowsAsk(tool: unknown, input: unknown, reason: unknown, askText: string): boolean {
  if (tool !== 'Bash' || typeof reason !== 'string' || !reason.includes(askText)) return false
  const domains = (input as { allowed_domains?: unknown } | undefined)?.allowed_domains
  return !(Array.isArray(domains) ? domains.length > 0 : domains)
}
