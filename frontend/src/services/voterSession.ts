const VOTER_TOKEN_KEY = 'tt_voter_token_v1'
const MODERATOR_PREFIX = 'tt_moderator_'
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,128}$/

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Private mode or blocked storage: the session still works in memory.
  }
}

function removeStorage(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Ignore blocked storage.
  }
}

let memoryVoterToken: string | null = null

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < byteLength; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** Anonymous device token. Only its SHA-256 hash is ever stored on the server. */
export function getVoterToken(): string {
  const stored = readStorage(VOTER_TOKEN_KEY)
  if (stored && TOKEN_PATTERN.test(stored)) return stored
  if (memoryVoterToken) return memoryVoterToken
  memoryVoterToken = randomHex(24)
  writeStorage(VOTER_TOKEN_KEY, memoryVoterToken)
  return memoryVoterToken
}

function moderatorKey(code: string): string {
  return `${MODERATOR_PREFIX}${code.toUpperCase()}`
}

export function getModeratorToken(code: string): string | null {
  const stored = readStorage(moderatorKey(code))
  return stored && TOKEN_PATTERN.test(stored) ? stored : null
}

export function saveModeratorToken(code: string, token: string): void {
  writeStorage(moderatorKey(code), token)
}

export function clearModeratorToken(code: string): void {
  removeStorage(moderatorKey(code))
}

export function readHashParams(): URLSearchParams {
  const hash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash
  return new URLSearchParams(hash)
}
