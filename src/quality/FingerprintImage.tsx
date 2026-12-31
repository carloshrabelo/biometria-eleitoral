import { useMemo } from 'react'
import { sequence } from '../mocks/random'
import { qualityFilter } from './qualityFilter'

type Pattern = 'whorl' | 'loop' | 'arch'
const CENTER = { x: 30, y: 40 }

/** A ridge as a path through points, closed or not. */
const path = (points: [number, number][], closed = false) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}${closed ? 'Z' : ''}`

/** The ridges of a drawn fingerprint: whorls (rings), loops (an U open below) or arches (waves), drawn from the seed. */
function ridges(seed: string): { pattern: Pattern; paths: string[]; gaps: string[] } {
  const random = sequence(`fingerprint-${seed}`)
  const pattern: Pattern = (['whorl', 'loop', 'loop', 'arch'] as const)[Math.floor(random() * 4)]
  const cx = CENTER.x + (random() - 0.5) * 8
  const cy = CENTER.y + (random() - 0.5) * 10
  const phase = random() * Math.PI * 2
  const paths: string[] = []
  for (let ring = 1; ring <= 13; ring++) {
    const radius = ring * 3.1
    const wobble = (angle: number) => 1 + 0.05 * Math.sin(3 * angle + phase + ring)
    if (pattern === 'arch') {
      const base = 8 + ring * 5.4
      const points: [number, number][] = []
      for (let x = 0; x <= 60; x += 3)
        points.push([x, base - (9 - ring * 0.4) * Math.exp(-(((x - cx) / 14) ** 2)) + Math.sin(x / 7 + phase) * 0.8])
      paths.push(path(points))
    } else if (pattern === 'whorl') {
      const points: [number, number][] = []
      for (let step = 0; step < 36; step++) {
        const angle = (step / 36) * Math.PI * 2
        points.push([cx + radius * Math.cos(angle) * wobble(angle), cy + radius * 1.2 * Math.sin(angle) * wobble(angle)])
      }
      paths.push(path(points, true))
    } else {
      // The top half of a ring, its two ends going down to the base of the finger.
      const points: [number, number][] = [[cx - radius, 84]]
      for (let step = 0; step <= 18; step++) {
        const angle = Math.PI + (step / 18) * Math.PI
        points.push([cx + radius * Math.cos(angle) * wobble(angle), cy + radius * 1.2 * Math.sin(angle) * wobble(angle)])
      }
      points.push([cx + radius, 84])
      paths.push(path(points))
    }
  }
  // Breaks in some ridges, like ridge endings (minutiae).
  const gaps = paths.map(() => (random() < 0.35 ? `${Math.round(14 + random() * 30)} ${(1.5 + random() * 2).toFixed(1)}` : ''))
  return { pattern, paths, gaps }
}

/**
 * A mock fingerprint, drawn from the registration and the finger (never a real one), shown as good as its quality
 * score through a CSS filter: blurred, washed out and faded as the score drops. Visual only (aria-hidden): the score
 * and the NFIQ go as text beside it.
 */
export function FingerprintImage({ seed, score, className }: { seed: string; score: number; className?: string }) {
  const { pattern, paths, gaps } = useMemo(() => ridges(seed), [seed])
  const clip = `tip-${seed}`
  return (
    <svg
      data-component="FingerprintImage"
      data-pattern={pattern}
      viewBox="0 0 60 80"
      aria-hidden="true"
      className={className}
      style={{ filter: qualityFilter(score) }}
    >
      <defs>
        <clipPath id={clip}>
          <ellipse cx={30} cy={42} rx={27} ry={37} />
        </clipPath>
      </defs>
      <ellipse cx={30} cy={42} rx={27} ry={37} fill="#f6e7d2" />
      <g clipPath={`url(#${clip})`} fill="none" stroke="#8a3b1f" strokeWidth={1.6} strokeLinecap="round">
        {paths.map((d, index) => (
          <path key={index} d={d} strokeDasharray={gaps[index] || undefined} />
        ))}
      </g>
    </svg>
  )
}
