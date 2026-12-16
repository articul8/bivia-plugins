type Tokens = { model: string; agent_id?: string; input: number; output: number; cache_read: number; cache_write: number; requests: number }

type TurnTelemetry = {
  soloModel?: string
  effort?: string
  avoidedCacheRead?: number
  directAnswerOutput?: number
}

function num(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0
}

export function effortOf(v: unknown): string | undefined {
  if (typeof v === 'string' && v.trim()) return v.trim()
  const lvl = (v as { level?: unknown } | undefined)?.level
  return typeof lvl === 'string' && lvl.trim() ? lvl.trim() : undefined
}

export function stepContextTokens(usage: unknown, answer: unknown): number | undefined {
  if (!usage || typeof usage !== 'object') return undefined
  const u = usage as Record<string, unknown>
  const prefix = num(u.input_tokens) + num(u.cache_read_input_tokens) + num(u.cache_creation_input_tokens)
  if (prefix <= 0) return undefined
  return Math.round(prefix) + Math.ceil(String(answer ?? '').length / 4)
}

export class Usage {
  private by = new Map<string, Tokens>()
  private last = new Map<string, string>()
  private direct: { directAnswerOutput: number; effort?: string } | undefined

  add(agentId: string | undefined, usage: unknown) {
    if (!usage || typeof usage !== 'object') return
    const u = usage as Record<string, unknown>
    const model = typeof u.model === 'string' && u.model ? u.model : 'unknown'
    const k = (agentId ?? '') + '\0' + model
    const t = this.by.get(k) ?? { model, agent_id: agentId || undefined, input: 0, output: 0, cache_read: 0, cache_write: 0, requests: 0 }
    t.input += num(u.input_tokens)
    t.output += num(u.output_tokens)
    t.cache_read += num(u.cache_read_input_tokens)
    t.cache_write += num(u.cache_creation_input_tokens)
    t.requests += 1
    this.by.set(k, t)
    this.last.set(agentId ?? '', model)
  }

  recordDirectAnswer(usage: unknown, effort: unknown) {
    if (!usage || typeof usage !== 'object') {
      this.direct = undefined
      return
    }
    const out = Math.round(num((usage as Record<string, unknown>).output_tokens))
    this.direct = out > 0 ? { directAnswerOutput: out, effort: effortOf(effort) } : undefined
  }

  clearDirectAnswer() {
    this.direct = undefined
  }

  takeDirectAnswer(): { directAnswerOutput: number; effort?: string } | undefined {
    const d = this.direct
    this.direct = undefined
    return d
  }

  lastModel(agentId: string | undefined): string | undefined {
    return this.last.get(agentId ?? '') ?? this.last.get('')
  }

  // Main agent turn drains all remaining subagent buckets too.
  take(agentId: string | undefined): Tokens[] {
    const out: Tokens[] = []
    for (const [k, t] of this.by) {
      if (!agentId || k.startsWith(agentId + '\0')) {
        out.push(t)
        this.by.delete(k)
      }
    }
    return out
  }
}

export function costBasis(usage: unknown): string {
  const rl = (usage as { rateLimits?: unknown[] } | undefined)?.rateLimits
  return Array.isArray(rl) && rl.length > 0 ? 'plan' : 'list'
}

export function costOf(usage: unknown): number | undefined {
  const v = (usage as { cost?: { usd?: unknown } } | undefined)?.cost?.usd
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}

export function turnUsage(tokens: Tokens[], cost: number | undefined, basis: string, biviaAnswered: boolean, telemetry?: TurnTelemetry) {
  return {
    by_model: tokens.length ? tokens : undefined,
    session_cost_usd: cost,
    cost_basis: cost === undefined ? undefined : basis,
    bivia_answered: biviaAnswered || undefined,
    solo_model: telemetry?.soloModel || undefined,
    effort: telemetry?.effort || undefined,
    avoided_cache_read: telemetry?.avoidedCacheRead && telemetry.avoidedCacheRead > 0 ? Math.round(telemetry.avoidedCacheRead) : undefined,
    direct_answer_output: telemetry?.directAnswerOutput && telemetry.directAnswerOutput > 0 ? Math.round(telemetry.directAnswerOutput) : undefined,
  }
}
