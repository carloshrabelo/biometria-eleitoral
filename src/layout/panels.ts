import { ChartBarIcon, FunnelIcon, type Icon, ListBulletsIcon, SquaresFourIcon, StackIcon } from '@phosphor-icons/react'

/** The side panel tabs, in the order of the reference screens; each name is t('common:panels.<id>'). */
export const PANELS = [
  { id: 'base', icon: StackIcon },
  { id: 'legend', icon: ListBulletsIcon },
  { id: 'analysis', icon: ChartBarIcon },
  { id: 'dashboard', icon: SquaresFourIcon },
] as const satisfies readonly { id: string; icon: Icon }[]

export type PanelId = (typeof PANELS)[number]['id']

/** The filters change what the other panels show: they open in a second drawer level, beside the open panel. */
export const FILTERS = { icon: FunnelIcon } as const
