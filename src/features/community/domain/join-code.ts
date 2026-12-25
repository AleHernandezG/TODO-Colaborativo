const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const shape = new RegExp(`^[${alphabet}]{3}-[${alphabet}]{4}$`)
const wholeCode = new RegExp(`(?<![A-Z0-9-])[${alphabet}]{3}-[${alphabet}]{4}(?![A-Z0-9-])`, 'g')
const lookalikes = /[O0I1]/

export function normalizeJoinCode(raw: string): string {
  const letters = raw
    .toUpperCase()
    .split('')
    .filter((character) => alphabet.includes(character))
    .join('')
    .slice(0, 7)

  return letters.length > 3 ? `${letters.slice(0, 3)}-${letters.slice(3)}` : letters
}

export type JoinCodeEntry = { code: string; hasLookalike: boolean }

export function readJoinCode(raw: string): JoinCodeEntry {
  const pasted = raw.toUpperCase().match(wholeCode)?.at(-1)
  if (pasted) {
    return { code: pasted, hasLookalike: false }
  }

  return { code: normalizeJoinCode(raw), hasLookalike: lookalikes.test(raw.toUpperCase()) }
}

export function isValidJoinCode(code: string): boolean {
  return shape.test(code)
}

export type JoinCodeExpiry = { status: 'expired' } | { status: 'valid'; daysLeft: number }

const dayMs = 86_400_000

export function joinCodeExpiry(expiresAt: string, now: Date): JoinCodeExpiry {
  const remaining = new Date(expiresAt).getTime() - now.getTime()

  if (!Number.isFinite(remaining) || remaining <= 0) {
    return { status: 'expired' }
  }

  return { status: 'valid', daysLeft: Math.floor(remaining / dayMs) }
}
