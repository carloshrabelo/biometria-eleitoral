import type { LayerDisplay } from './types'

/** The displays of the Ocorrências layer in the legend, in legend order: the zones as points, or the areas. */
export const DISPLAYS: readonly { value: LayerDisplay; label: string }[] = [
  { value: 'points', label: 'Pontos' },
  { value: 'cluster', label: 'Agrupamento' },
  { value: 'heat', label: 'Mapa de calor' },
  { value: 'shape', label: 'Áreas' },
]

/** The color of the aggregated points (cluster). */
export const CLUSTER_COLOR = '#39E388'

/** The heat map colors, from low to high density (blue to red). */
export const HEAT_GRADIENT = ['#0000ff', '#00ffff', '#00ff00', '#ffff00', '#ff0000']
