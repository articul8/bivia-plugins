// AbovePrompt status band; parts drop from the end to fit bodyColumns.

import type { Mode } from '../cards/types.ts'

type BandData = {
  on?: boolean
  off?: boolean
  warnings?: string[]
  paused?: boolean
  solo?: boolean
  saved?: string
  trimmed?: string
}

function bandParts(mode: Mode, d: BandData): string[] {
  if (d.off) return mode === 'quiet' ? [] : ['Bivia', 'off']
  if (!d.on) return []
  const state = [...(d.warnings ?? []).map(w => '! ' + w), d.paused ? 'Decide paused' : ''].filter(Boolean)
  if (mode === 'quiet') return state.length ? ['Bivia', ...state] : []
  const solo = d.solo && !state.length ? 'Solo' : ''
  // Report only input/context tokens saved (deterministic). We do NOT claim $ or output-token
  // savings — those require pricing assumptions and adversarial quality testing we haven't done.
  const parts = ['Bivia', ...state, solo, d.trimmed ? d.trimmed + ' input tok saved' : ''].filter(Boolean)
  return parts.length > 1 ? parts : ['Bivia', 'on']
}

function bandText(mode: Mode, d: BandData, columns?: number): string | undefined {
  const parts = bandParts(mode, d)
  while (parts.length > 1 && columns && columns > 0 && parts.join(' · ').length > columns) parts.pop()
  return parts.length ? parts.join(' · ') : undefined
}

export function band(el, mode: Mode, d: BandData, columns?: number) {
  const text = bandText(mode, d, columns)
  if (!text) return undefined
  return el.Box({ key: 'bivia-band', children: [el.Text({ dimColor: true, children: [text] })] })
}
