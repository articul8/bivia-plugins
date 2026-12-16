import type { Message } from './engine.ts'

const TAIL = 6

export function firstMainStep(e: { agentId?: unknown; index?: unknown }): boolean {
  return !e.agentId && e.index === 0
}

export function tail(messages: unknown): Message[] {
  if (!Array.isArray(messages)) return []
  return messages.slice(-TAIL).map(m => ({ role: String(m?.role ?? ''), text: String(m?.text ?? '') }))
}

// Streams plain answer text so the transcript holds no `[Bivia · NN%]` prefix for Claude to mimic.
export function answerStep(e: { turnId?: unknown; index?: unknown }, text: string) {
  return {
    chunk: { kind: 'text', index: 0, text },
    result: { turnId: e.turnId, index: e.index, answer: text, toolUses: [], stopReason: 'end_turn', usage: null },
  }
}
