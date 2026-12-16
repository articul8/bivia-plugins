// Joins a UserMessage render to its Decide record (subject_digest), since hooks see no message ids.
// FNV-1a 32 of the whitespace-normalized UTF-8 text, 8 hex digits; same as Go contract.Digest.

function normalize(text: unknown): string {
  return String(text ?? '').replace(/\s+/g, ' ').trim()
}

function utf8(s: string): number[] {
  const out: number[] = []
  for (const ch of s) {
    const c = ch.codePointAt(0) as number
    if (c < 0x80) out.push(c)
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63))
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63))
  }
  return out
}

export function digest(text: unknown): string {
  let h = 0x811c9dc5
  for (const b of utf8(normalize(text))) {
    h ^= b
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}
