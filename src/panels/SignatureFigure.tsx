import { useTranslation } from 'react-i18next'
import { sequence } from '../mocks/random'

/** The system's handwriting fonts, from the most signature-like to the generic one. */
const SIGNATURE_FONTS = "'Snell Roundhand', 'Segoe Script', 'Brush Script MT', 'Apple Chancery', 'URW Chancery L', cursive"

/** The first and last names, as one signs. */
const signedName = (name: string) => {
  const parts = name.split(/\s+/).filter(Boolean)
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]}` : name
}

/**
 * A registration's signature, illustrative (the data has no signatures): the name in handwriting, with a flourish
 * below. The stroke comes from the group (`caseId`), and each registration varies the tilt, the scale and the flourish
 * a little, like the same person signing on different days. Always the same for the same registration.
 */
export function SignatureFigure({ name, caseId, registrationId }: { name: string; caseId: string; registrationId: string }) {
  const { t } = useTranslation('analysis')
  const ofCase = sequence(`signature-${caseId}`)
  const ofRegistration = sequence(`signature-${registrationId}`)
  const vary = (base: number, amplitude: number) => base + (ofRegistration() - 0.5) * amplitude
  const tilt = vary(-4 - ofCase() * 6, 4)
  const slant = vary(-10 - ofCase() * 10, 6)
  const scale = vary(0.92 + ofCase() * 0.16, 0.1)
  const peso = 1 + ofCase() * 0.8
  // The flourish: a curve that starts below the name and comes back, with random heights.
  const [y1, y2, y3] = [ofCase(), ofCase(), ofCase()].map((value) => vary(64 + value * 14, 6))
  const flourish = `M 24 ${y1} C 90 ${y2 + 10}, 180 ${y3 - 12}, 250 ${y2} S 300 ${y1 - 8}, 276 ${y3 - 2}`

  return (
    <svg
      data-component="SignatureFigure"
      viewBox="0 0 320 90"
      role="img"
      aria-label={t('signature', { name })}
      className="h-24 w-full rounded-md border border-border bg-background text-foreground"
    >
      {/* The baseline, as on a document. */}
      <line x1="16" x2="304" y1="80" y2="80" className="stroke-border" strokeWidth="1" />
      <g transform={`translate(160 52) rotate(${tilt}) skewX(${slant}) scale(${scale})`}>
        <text
          textAnchor="middle"
          fontFamily={SIGNATURE_FONTS}
          fontSize="34"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth={peso * 0.4}
          className="select-none"
        >
          {signedName(name)}
        </text>
      </g>
      <path d={flourish} fill="none" stroke="currentColor" strokeWidth={peso} strokeLinecap="round" />
    </svg>
  )
}
