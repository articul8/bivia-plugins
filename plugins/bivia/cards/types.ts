// Display record types matching engine contract.Record (display.FromEntry).

export const MODES = ['cards', 'quiet', 'all', 'off'] as const
export type Mode = (typeof MODES)[number]

export type Meter = { name: string; value: number; max?: number; label?: string }

export type Evidence = {
  source?: string
  span?: string
  digest?: string
  removed?: boolean
  label?: string
}

export type Rec = {
  id: string
  check: string
  verdict?: string
  status?: string
  action_taken?: string
  p?: number
  latency_ms?: number
  model?: string
  meters?: Meter[]
  chip?: string
  reason?: string
  evidence?: Evidence[]
  input_tokens?: number
  billable_tokens?: number
  session_id?: string
  turn_id?: string
  agent_id?: string
  tool_use_id?: string
  foreground?: boolean
  severity?: string
  next_action?: string
  user_outcome?: string
  target?: string
  category?: string
  trimmed_tokens?: number
  subject_digest?: string
  ask_text?: string
  asking?: boolean // open guard ask whose dialog hides ask_text
}

export type El = { Box: (props: object) => unknown; Text: (props: object) => unknown }
