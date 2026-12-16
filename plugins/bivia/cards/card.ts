// Pure card renderer; props stay within Claude Code 2.1.295+ Box/Text primitives.

import type { El, Evidence, Meter, Mode, Rec } from './types.ts'

const BRAND = 'Bivia'

export type Spec = {
  label: string
  lead: string[]
  body?: (el: El, r: Rec) => unknown[]
}

type Tone = 'ok' | 'info' | 'warn' | 'bad' | 'muted'
const COLOR: Record<Tone, string> = { ok: 'green', info: 'blue', warn: 'yellow', bad: 'red', muted: 'gray' }

type Phase = 'pending' | 'flagged' | 'unavailable' | 'clean'

function phase(r: Rec): Phase {
  if (r.status === 'pending') return 'pending'
  if (r.foreground) return 'flagged'
  if (r.status === 'unavailable' || r.verdict === 'unavailable') return 'unavailable'
  return 'clean'
}

// Suppress open Guard asks when the permission dialog already displays Bivia's text.
function unanswered(r: Rec): boolean {
  return r.action_taken === 'asked' && !r.user_outcome && !r.asking
}

function tone(r: Rec): Tone {
  const p = phase(r)
  if (p === 'pending' || p === 'unavailable') return 'muted'
  const a = String(r.action_taken ?? '')
  if (a === 'asked') return r.user_outcome === 'allowed' ? 'ok' : r.user_outcome ? 'bad' : 'warn'
  if (a === 'denied' || a === 'removed') return 'bad'
  return r.foreground ? 'info' : 'ok'
}

function secs(ms?: number): string {
  if (!ms) return ''
  return ms >= 1000 ? (ms / 1000).toFixed(1) + ' s' : Math.round(ms) + ' ms'
}

export function cap(s?: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''
}

function headline(r: Rec): string {
  if (r.action_taken === 'asked') return r.user_outcome === 'allowed' ? 'Allowed by you' : r.user_outcome ? 'Denied by you' : 'Asked you'
  if (r.action_taken === 'denied') return 'Blocked by Guard'
  return cap(r.chip || r.verdict)
}

function headerVerdict(r: Rec): string | undefined {
  return r.action_taken === 'asked' ? undefined : headline(r)
}

function askOutcomeLine(r: Rec): string | undefined {
  if (r.action_taken === 'asked') {
    if (r.user_outcome !== 'rejected_or_cancelled') return undefined
    return r.check === 'injection' ? 'The skill did not load.' : 'The command did not run.'
  }
  if (r.user_outcome === 'rejected_or_cancelled') return 'You denied execution; the command did not run.'
  if (r.user_outcome === 'allowed') return 'You allowed execution.'
  return undefined
}

function bar(value: number, max = 1): string {
  const n = Math.max(0, Math.min(8, Math.round((value / max) * 8)))
  return '▰'.repeat(n) + '▱'.repeat(8 - n)
}

function pct(v: number): string {
  return Math.round(Math.max(0, Math.min(1, v)) * 100) + '%'
}

function meterText(m: Meter, withBar = true): string {
  // A 0..1 meter (probability/fraction: confidence, saved) reads as a percentage; a meter with an
  // explicit max > 1 (a count) keeps the "N of M" form.
  const scalar = m.max && m.max !== 1 ? m.value.toFixed(2) + ' of ' + m.max : pct(m.value)
  return [m.name, m.label, withBar ? bar(m.value, m.max ?? 1) : '', scalar].filter(Boolean).join(' ')
}

function parts(...xs: (string | undefined)[]): string {
  return xs.filter(x => x !== undefined && x !== '').join(' · ')
}

function lead(r: Rec, s: Spec): string | undefined {
  const ms = r.meters ?? []
  const m = s.lead.map(n => ms.find(x => x.name === n)).find(Boolean) ?? ms[0]
  return m ? meterText(m, false) : undefined
}

function folded(el: El, r: Rec, s: Spec) {
  return el.Box({ key: 'bivia-fold-' + r.id, children: [
    el.Text({ dimColor: true, children: [parts(BRAND, secs(r.latency_ms), s.label, headline(r), r.target, lead(r, s))] }),
  ] })
}

function pending(el: El, r: Rec, s: Spec) {
  return el.Box({ key: 'bivia-wait-' + r.id, children: [
    el.Text({ dimColor: true, children: [parts(BRAND, s.label, 'Deciding', r.target)] }),
  ] })
}

function unavailable(el: El, r: Rec, s: Spec) {
  return el.Box({ key: 'bivia-na-' + r.id, children: [
    el.Text({ dimColor: true, children: [parts(BRAND, s.label, 'Unavailable', r.target)] }),
  ] })
}

// Exclude internal prompt join digests and the card's own tool input ref.
function visibleRefs(r: Rec): Evidence[] {
  return (r.evidence ?? []).filter(ev => !(ev.source === 'prompt' && ev.span === 'subject') &&
    !(r.tool_use_id && ev.source === 'tool_use:' + r.tool_use_id && ev.span === 'input'))
}

function refsLine(el: El, r: Rec): unknown[] {
  const refs = visibleRefs(r)
  if (!refs.length) return []
  return [el.Text({ dimColor: true, children: ['Evidence: ' + refs.map(refLabel).join(', ')] })]
}

function refLabel(ev: Evidence): string {
  if (ev.label) return ev.label
  if (String(ev.source ?? '').startsWith('tool_use:')) return ['tool', ev.span].filter(Boolean).join(' ')
  return [ev.source, ev.span].filter(Boolean).join(' ')
}

export function evidence(el: El, r: Rec, title: string): unknown[] {
  const refs = visibleRefs(r)
  if (!refs.length) return []
  return [
    el.Text({ dimColor: true, children: [title] }),
    ...refs.map(ev => el.Box({ flexDirection: 'column', paddingLeft: 1, children: [
      el.Text({ dimColor: true, children: [refLabel(ev) + (ev.removed ? ' (removed)' : '')] }),
    ] })),
  ]
}

function full(el: El, r: Rec, s: Spec) {
  const t = tone(r)
  const frame = t === 'bad' ? 'red' : t === 'warn' ? 'yellow' : t === 'ok' ? 'green' : 'blue'
  const ms = r.meters ?? []
  const body = s.body ? s.body(el, r) : refsLine(el, r)
  const outcomeLine = askOutcomeLine(r)
  return el.Box({
    key: 'bivia-card-' + r.id, flexDirection: 'column', borderStyle: 'round', borderColor: frame, paddingX: 1,
    children: [
      el.Box({ flexDirection: 'row', justifyContent: 'space-between', children: [
        el.Text({ color: 'blue', children: [parts('⚡ ' + BRAND, secs(r.latency_ms), s.label, headerVerdict(r), r.target)] }),
      ] }),
      el.Box({ flexDirection: 'row', gap: 2, children: [
        el.Box({ flexShrink: 0, children: [
          el.Text({ bold: true, color: COLOR[t], children: ['● ' + (headline(r) || s.label)] }),
        ] }),
        el.Box({ flexDirection: 'column', flexShrink: 1, children: [
          ...(ms.length ? [el.Box({ flexDirection: 'row', flexWrap: 'wrap', columnGap: 3, children: ms.map(m => el.Text({ children: [meterText(m)] })) })] : []),
          ...body,
          ...(r.reason ? [el.Text({ dimColor: true, children: [cap(r.reason)] })] : []),
          ...(outcomeLine ? [el.Text({ dimColor: true, children: [outcomeLine] })] : []),
        ] }),
      ] }),
    ],
  })
}

export function draw(el: El, r: Rec, mode: Mode, s: Spec) {
  const p = phase(r)
  if (mode === 'off' || unanswered(r) || (mode !== 'all' && p !== 'flagged')) return undefined
  switch (p) {
    case 'flagged':
      // Focus is ambient context-trimming — the band already reports the aggregate savings, so even
      // in 'cards' mode it stays a single dim line, never a bordered box. The outcome, not Bivia,
      // stays front and center. Verbose 'all' mode still shows the full card for inspection.
      if (r.check === 'focus' && mode !== 'all') return folded(el, r, s)
      return mode === 'quiet' ? folded(el, r, s) : full(el, r, s)
    case 'pending':
      return pending(el, r, s)
    case 'unavailable':
      return unavailable(el, r, s)
    default:
      return folded(el, r, s)
  }
}
