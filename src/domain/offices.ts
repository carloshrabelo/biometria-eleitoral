import type { PointDisplay, LegendItem } from './types'

/** The display options for the offices in the legend, in legend order. */
export const DISPLAYS: readonly { value: PointDisplay; label: string }[] = [
  { value: 'points', label: 'Pontos' },
  { value: 'cluster', label: 'Agrupamento' },
  { value: 'heat', label: 'Mapa de calor' },
]

/** The color of the aggregated points (cluster). */
export const CLUSTER_COLOR = '#39E388'

/** The heat map colors, from low to high density (blue to red). */
export const HEAT_GRADIENT = ['#0000ff', '#00ffff', '#00ff00', '#ffff00', '#ff0000']

/** The offices' legend in each display: the pin; the pin and the cluster; or the density scale. */
export function officeItems(display: PointDisplay, pin: LegendItem): LegendItem[] {
  if (display === 'cluster') return [pin, { label: 'Cartórios agrupados (com a quantidade)', color: CLUSTER_COLOR, registrations: 0 }]
  if (display === 'heat')
    return [
      {
        label: 'Densidade de ocorrências (pluralidades pesam 3), da baixa à alta',
        color: `linear-gradient(to right, ${HEAT_GRADIENT.join(', ')})`,
        registrations: 0,
      },
    ]
  return [pin]
}
