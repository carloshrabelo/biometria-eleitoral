/**
 * The CSS filter that shows a mocked picture (an illustrated face or a drawn fingerprint) as good or bad as its quality
 * score: the lower the score, the more blurred, washed out and faded. 100 leaves the picture as it is.
 */
export function qualityFilter(score: number) {
  const loss = Math.min(1, Math.max(0, (100 - score) / 100))
  const blur = Math.round(loss * 40) / 10
  const saturate = Math.round((1 - loss * 0.9) * 100)
  const opacity = Math.round((1 - loss * 0.65) * 100)
  return `blur(${blur}px) saturate(${saturate}%) opacity(${opacity}%)`
}
