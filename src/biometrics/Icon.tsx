import { HandPalmIcon } from '@phosphor-icons/react'
import { cn } from '../puniui/lib/utils'

/** A head in profile facing right (the same as in the analysis figure), in a 58 × 68 box. */
const HEAD_PATH = 'M18 66V54C7 50 2 39 2 29 2 13 14 2 29 2c13 0 23 9 23 22l5 11-6 2v9c0 5-3 7-8 7h-7v13Z'

function Head({ className }: { className?: string }) {
  return (
    <svg data-component="Head" viewBox="0 0 58 68" className={className} aria-hidden="true" fill="currentColor">
      <path d={HEAD_PATH} />
    </svg>
  )
}

/** Which biometrics the icon stands for: fingerprint, face, or both. */
export type BiometricsKind = 'face' | 'fingerprint' | 'faceAndFingerprint'

/** The biometrics icon: a red circle with the hand (fingerprint), the head (face) or both. */
export function Icon({ kind, className }: { kind: BiometricsKind; className?: string }) {
  return (
    <span
      data-component="BiometricsIcon"
      data-kind={kind}
      aria-hidden="true"
      className={cn(
        'relative inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground',
        className,
      )}
    >
      {kind === 'fingerprint' && <HandPalmIcon weight="fill" className="size-5" />}
      {kind === 'face' && <Head className="size-5" />}
      {kind === 'faceAndFingerprint' && (
        <>
          <HandPalmIcon weight="fill" className="absolute top-1.5 left-1.5 size-4" />
          <Head className="absolute right-1.5 bottom-1.5 size-3.5" />
        </>
      )}
    </span>
  )
}
