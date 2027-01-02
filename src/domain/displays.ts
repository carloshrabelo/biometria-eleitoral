import i18n from '../i18n'
import type { LayerDisplay, LayerId, LegendItem } from './types'

/** The displays of the Ocorrências layer in the legend, in legend order: the zones as points, or the areas. */
export const DISPLAYS: readonly LayerDisplay[] = ['points', 'cluster', 'heat', 'shape']

/** The displays a legend layer offers: all of them in Ocorrências; points or clusters in Top 10 Pluralidades. */
export const layerDisplays = (id: LayerId): readonly LayerDisplay[] => (id === 'top-pluralities' ? ['points', 'cluster'] : DISPLAYS)

/** A display's name in the current language. */
export const displayLabel = (display: LayerDisplay) => i18n.t(`map:displays.${display}`)

/** A legend layer's title in the current language. */
export const layerTitle = (id: LayerId) => i18n.t(`map:layers.${id}.title`)

/** A legend layer's note in the current language: its own, the re-enrollment one, or none (the offices). */
export function layerNote(id: LayerId): string | undefined {
  if (id === 'offices') return undefined
  if (id === 'top-pluralities') return i18n.t('map:layers.top-pluralities.note')
  return id === 'occurrences' ? i18n.t('map:layers.occurrences.note') : i18n.t('map:layers.reenrollmentNote')
}

/** The color of the offices in the legend. */
export const OFFICE_COLOR = '#2D3776'

/** The legend of the offices layer: a single item. */
export const officeItems = (): LegendItem[] => [{ label: i18n.t('map:legend.office'), color: OFFICE_COLOR, registrations: 0 }]

/** The color of the aggregated points (cluster). */
export const CLUSTER_COLOR = '#39E388'

/** The heat map colors, from low to high density (blue to red). */
export const HEAT_GRADIENT = ['#0000ff', '#00ffff', '#00ff00', '#ffff00', '#ff0000']
