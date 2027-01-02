import type { SVGProps } from 'react'
import type { FingerName, Hand } from '../domain/types'

type Point2D = { x: number; y: number }

/**
 * A left hand seen from the palm, in a 60 × 84 box, with the thumb on the right. For the right hand, the box is
 * mirrored. `tip` is where the chip's line touches the finger; `chip`, the chip's centre.
 */
const FINGER_NAMES: Record<FingerName, { shape: SVGProps<SVGRectElement>; tip: Point2D; chip: Point2D }> = {
  little: { shape: { x: 8, y: 26, width: 10, height: 26 }, tip: { x: 13, y: 29 }, chip: { x: -22, y: 30 } },
  ring: { shape: { x: 19.5, y: 14, width: 10, height: 36 }, tip: { x: 24.5, y: 17 }, chip: { x: 0, y: -4 } },
  middle: { shape: { x: 31, y: 8, width: 10, height: 40 }, tip: { x: 36, y: 11 }, chip: { x: 36, y: -12 } },
  index: { shape: { x: 42.5, y: 14, width: 10, height: 36 }, tip: { x: 47.5, y: 17 }, chip: { x: 72, y: -4 } },
  thumb: {
    shape: { x: 44, y: 40, width: 10, height: 30, transform: 'rotate(35 49 70)' },
    tip: { x: 64, y: 48 },
    chip: { x: 90, y: 30 },
  },
}

const FINGER_ORDER: FingerName[] = ['little', 'ring', 'middle', 'index', 'thumb']
const HAND_WIDTH = 60
const CHIP = { width: 28, height: 18 }
/** Each hand's origin in the drawing: both with the thumb inwards. */
const HAND_ORIGIN: Record<Hand, Point2D> = { left: { x: 40, y: 30 }, right: { x: 200, y: 30 } }

// Classes written out in full so Tailwind finds them.
const fillOf = (value: number, limit: number) => (value >= limit ? 'fill-success' : 'fill-destructive')
const textLabel = (value: number, limit: number) => (value >= limit ? 'fill-success-foreground' : 'fill-destructive-foreground')

function Chip({ x, y, value, limit }: Point2D & { value: number; limit: number }) {
  return (
    <g data-component="Chip">
      <rect
        x={x - CHIP.width / 2}
        y={y - CHIP.height / 2}
        width={CHIP.width}
        height={CHIP.height}
        rx={4}
        className={fillOf(value, limit)}
      />
      <text x={x} y={y} textAnchor="middle" dominantBaseline="central" className={textLabel(value, limit)} fontSize={12} fontWeight={800}>
        {value}
      </text>
    </g>
  )
}

function DrawnFinger({ finger, value, limit }: { finger: FingerName; value: number | undefined; limit: number }) {
  return (
    <rect
      data-component="DrawnFinger"
      rx={5}
      className={value === undefined ? 'fill-muted' : fillOf(value, limit)}
      {...FINGER_NAMES[finger].shape}
    />
  )
}

function DrawnHand({ hand, scores, limit }: { hand: Hand; scores: Partial<Record<FingerName, number>>; limit: number }) {
  const origin = HAND_ORIGIN[hand]
  const mirror = hand === 'right'
  // On the right hand the box is mirrored; the chips are not, so the text does not come out reversed.
  const x = (value: number) => (mirror ? HAND_WIDTH - value : value)

  return (
    <g data-component="DrawnHand" transform={`translate(${origin.x} ${origin.y})`}>
      <g transform={mirror ? `translate(${HAND_WIDTH} 0) scale(-1 1)` : undefined} className="stroke-muted-foreground" strokeWidth={1.5}>
        {/* The thumb comes before the palm, which covers its base. */}
        <DrawnFinger finger="thumb" value={scores.thumb} limit={limit} />
        <rect x={8} y={40} width={44} height={44} rx={12} className="fill-muted" />
        {FINGER_ORDER.filter((finger) => finger !== 'thumb').map((finger) => (
          <DrawnFinger key={finger} finger={finger} value={scores[finger]} limit={limit} />
        ))}
      </g>
      {FINGER_ORDER.map((finger) => {
        const value = scores[finger]
        if (value === undefined) return null
        const { tip, chip } = FINGER_NAMES[finger]
        return (
          <g key={finger}>
            <line x1={x(chip.x)} y1={chip.y} x2={x(tip.x)} y2={tip.y} className="stroke-muted-foreground" strokeWidth={1} />
            <Chip x={x(chip.x)} y={chip.y} value={value} limit={limit} />
          </g>
        )
      })}
    </g>
  )
}

/** A head in profile, facing right, with the face score inside. */
function Head({ value, limit }: { value: number; limit: number }) {
  return (
    <g data-component="Head" transform="translate(306 44)">
      <path d="M18 66V54C7 50 2 39 2 29 2 13 14 2 29 2c13 0 23 9 23 22l5 11-6 2v9c0 5-3 7-8 7h-7v13Z" className={fillOf(value, limit)} />
      <text x={27} y={30} textAnchor="middle" dominantBaseline="central" className={textLabel(value, limit)} fontSize={14} fontWeight={800}>
        {value}
      </text>
    </g>
  )
}

/** The values the figure draws: the face and each finger, 0 to 100, and the limit of each (green from it, red below). */
export type FigureValues = {
  face: number
  fingers: { hand: Hand; finger: FingerName; score: number }[]
  limits: { face: number; finger: number }
}

/**
 * The two hands and the head of screen 04: the fingers and the face painted by their value, with the value beside. It
 * draws the collection quality and the similarity to the reference alike. Visual only (aria-hidden): the table below
 * it says the same to screen readers.
 */
export function BiometricsFigure({ face, fingers, limits }: FigureValues) {
  const byHand: Record<Hand, Partial<Record<FingerName, number>>> = { left: {}, right: {} }
  for (const { hand, finger, score } of fingers) byHand[hand][finger] = score

  return (
    <svg data-component="BiometricsFigure" viewBox="0 0 366 120" className="w-full" aria-hidden="true">
      <DrawnHand hand="left" scores={byHand.left} limit={limits.finger} />
      <DrawnHand hand="right" scores={byHand.right} limit={limits.finger} />
      <Head value={face} limit={limits.face} />
    </svg>
  )
}
