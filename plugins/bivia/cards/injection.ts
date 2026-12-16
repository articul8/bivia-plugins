import { evidence, type Spec } from './card.ts'

export const INJECTION: Spec = {
  label: 'Guard',
  lead: ['Injection', 'Confidence'],
  body: (el, r) => evidence(el, r, r.action_taken === 'removed' ? 'Removed' : 'Found in'),
}
