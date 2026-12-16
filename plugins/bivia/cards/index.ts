import { cap, draw, type Spec } from './card.ts'
import { DECIDE } from './decide.ts'
import { FOCUS } from './focus.ts'
import { GUARD } from './guard.ts'
import { INJECTION } from './injection.ts'
import type { El, Mode, Rec } from './types.ts'

const SPECS: Record<string, Spec> = {
  decide: DECIDE, guide: DECIDE, answer: DECIDE,
  risky_action: GUARD,
  injection: INJECTION,
  focus: FOCUS,
}

function specFor(check: string): Spec {
  return SPECS[check] ?? { label: cap(String(check).replace(/_/g, ' ')), lead: ['Confidence'] }
}

export function card(el: El, r: Rec, mode: Mode) {
  return draw(el, r, mode, specFor(r.check))
}
