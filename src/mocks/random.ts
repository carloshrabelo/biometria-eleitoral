/** A number from 0 to 1 that depends only on the text: the same values on every visit, with nothing stored. */
export function hashRandom(text: string) {
  let hash = 2166136261
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return (hash >>> 0) / 2 ** 32
}

/** A sequence of numbers from 0 to 1 that depends only on the text (mulberry32). */
export function sequence(text: string) {
  let state = Math.floor(hashRandom(text) * 2 ** 32)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}
