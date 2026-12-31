import { ChartBarIcon, FunnelIcon, type Icon, ListBulletsIcon, SquaresFourIcon, StackIcon } from '@phosphor-icons/react'

/** The side panel tabs, in the order of the reference screens (assets/). The content of each is in the TODO. */
export const PANELS = [
  { id: 'base', label: 'Mapa de fundo', icon: StackIcon },
  { id: 'legend', label: 'Legenda', icon: ListBulletsIcon },
  { id: 'analysis', label: 'Análise', icon: ChartBarIcon },
  { id: 'dashboard', label: 'Dashboard', icon: SquaresFourIcon },
] as const satisfies readonly { id: string; label: string; icon: Icon }[]

export type PanelId = (typeof PANELS)[number]['id']

/** The filters change what the other panels show: they open in a second drawer level, beside the open panel. */
export const FILTERS = { label: 'Filtros', icon: FunnelIcon } as const
