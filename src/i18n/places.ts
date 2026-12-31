import i18n from './index'

/** An electoral zone's name in the current language: "1ª Zona Eleitoral (Goiânia)", "Electoral zone 1 (Goiânia)". */
export const officeName = ({ number, municipality }: { number: number; municipality: string }) =>
  i18n.t('common:officeName', { number, municipality })

/**
 * A place's name in the current language: Brasil, the regions and the electoral zones (offices) are translated; states
 * and municipalities keep their own names.
 */
export function placeName(place: { kind?: string; id?: string; name?: string; number?: number; municipality?: string }) {
  if (place.kind === 'country') return i18n.t('common:place.country')
  if (place.kind === 'office' && place.number !== undefined && place.municipality)
    return officeName({ number: place.number, municipality: place.municipality })
  if (place.kind === 'region' && place.id && i18n.exists(`common:place.regions.${place.id}`))
    return i18n.t(`common:place.regions.${place.id}` as 'common:place.regions.1')
  return place.name ?? ''
}
