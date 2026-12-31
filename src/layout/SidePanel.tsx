import { XIcon } from '@phosphor-icons/react'
import { type KeyboardEvent, type ReactNode, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { IconButton } from '../puniui/components/ui/button'
import { Badge } from '../puniui/components/ui/badge'
import { cn } from '../puniui/lib/utils'
import { FILTERS, PANELS, type PanelId } from './panels'

const PANEL_ID = 'side-panel'
const FILTERS_ID = 'filters-drawer'
/** The position of the Filtros button in the column: 3rd, after Mapa de fundo and Legenda, where its tab used to be. */
const FILTERS_ORDER = 2

export type SidePanelProps = {
  active: PanelId
  open: boolean
  onActiveChange: (panel: PanelId) => void
  onOpenChange: (open: boolean) => void
  /** The content of the open tab. */
  children: ReactNode
  /**
   * The filters, in a second drawer level: a button below the tabs opens the drawer beside the panel (which keeps
   * showing its tab, to see the effect). `count` becomes the button's badge; `countLabel`, the text read with the name.
   */
  filters?: { open: boolean; onOpenChange: (open: boolean) => void; count: number; countLabel: string; content: ReactNode }
}

/**
 * Tabbed side panel, to the right of the map, as in the screens: buttons stuck to the panel's edge (the tabs) and the
 * tab's content beside them. Collapsed, it becomes a closed drawer and only the buttons remain; tapping a tab opens the
 * panel on it, tapping the open tab collapses it. On desktop the panel pushes the map; on a phone it opens over it.
 *
 * Keyboard: the tabs follow the ARIA tabs pattern (arrows, Home and End switch tabs; Enter or space toggles).
 */
export function SidePanel({ active, open, onActiveChange, onOpenChange, children, filters }: SidePanelProps) {
  const { t } = useTranslation()
  const current = PANELS.find(({ id }) => id === active) ?? PANELS[0]

  // Esc inside the filters drawer closes it and gives the focus back to the button.
  const drawer = useRef<HTMLElement>(null)
  const onFiltersOpenChange = filters?.onOpenChange
  useEffect(() => {
    const element = drawer.current
    if (!element || !onFiltersOpenChange) return
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      onFiltersOpenChange(false)
      document.getElementById('filters-toggle')?.focus()
    }
    element.addEventListener('keydown', onEscape)
    return () => element.removeEventListener('keydown', onEscape)
  }, [onFiltersOpenChange])

  const select = (panel: PanelId) => {
    if (panel === active) onOpenChange(!open)
    else {
      onActiveChange(panel)
      onOpenChange(true)
    }
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const index = PANELS.findIndex(({ id }) => id === active)
    const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: PANELS.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    const panel = PANELS[(next + PANELS.length) % PANELS.length]
    onActiveChange(panel.id)
    document.getElementById(`tab-${panel.id}`)?.focus()
  }

  return (
    <aside
      data-component="SidePanel"
      data-open={open}
      data-active={active}
      aria-label={t('panels.side')}
      className="relative z-20 flex shrink-0 max-md:absolute max-md:inset-y-0 max-md:right-0"
    >
      {/* Tabs stuck to the panel's edge (or the screen's, with the panel collapsed), with no bar behind: the column is
          only as tall as the buttons and the map shows below it. */}
      <div data-part="rail" className="absolute top-0 right-full flex flex-col overflow-hidden rounded-bl-2xl shadow-lg">
        {/* The tab list holds only tabs; with `contents`, its buttons go straight into the column and `order` puts
            Filtros (not a tab) in its former position, after Legenda. */}
        <div data-part="tabs" role="tablist" aria-label={t('panels.tabs')} aria-orientation="vertical" className="contents">
          {PANELS.map(({ id, icon: PanelIcon }, index) => (
            <button
              style={{ order: index < FILTERS_ORDER ? index : index + 1 }}
              key={id}
              data-part="tab"
              data-id={id}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={id === active}
              aria-controls={PANEL_ID}
              aria-expanded={id === active ? open : undefined}
              tabIndex={id === active ? 0 : -1}
              onClick={() => select(id)}
              onKeyDown={onKeyDown}
              className={cn(
                'flex w-20 cursor-pointer flex-col items-center gap-1 px-1 py-3 text-xs font-bold',
                'focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring',
                id === active && open ? 'bg-card text-primary-ink' : 'bg-primary text-primary-foreground hover:brightness-125',
              )}
            >
              <PanelIcon size={24} weight="fill" aria-hidden="true" />
              {t(`panels.${id}`)}
            </button>
          ))}
        </div>
        {filters && (
          // Not a tab: opens the filters drawer without switching the panel's tab.
          <button
            data-part="filters-toggle"
            style={{ order: FILTERS_ORDER }}
            id="filters-toggle"
            type="button"
            aria-expanded={filters.open}
            aria-controls={FILTERS_ID}
            onClick={() => filters.onOpenChange(!filters.open)}
            className={cn(
              'flex w-20 cursor-pointer flex-col items-center gap-1 px-1 py-3 text-xs font-bold',
              'focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring',
              filters.open ? 'bg-card text-primary-ink' : 'bg-primary text-primary-foreground hover:brightness-125',
            )}
          >
            <Badge content={filters.count}>
              <FILTERS.icon size={24} weight="fill" aria-hidden="true" />
            </Badge>
            {t('panels.filters')}
            {filters.count > 0 && <span className="sr-only"> ({filters.countLabel})</span>}
          </button>
        )}
      </div>

      {filters && (
        // The second level: beside the panel (on a phone, over it). Closed, zero width and inert, like the panel.
        <section
          data-part="filters-drawer"
          id={FILTERS_ID}
          aria-labelledby="filters-title"
          ref={drawer}
          inert={!filters.open}
          className={cn(
            'overflow-hidden border-border bg-card text-card-foreground transition-[width,visibility] duration-200 ease-out',
            // On a phone, with the panel open, it covers it; collapsed, it takes its place (with the buttons beside).
            open && 'max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-10',
            'max-md:shadow-xl md:border-l-2',
            filters.open ? 'w-[min(22rem,calc(100vw-5rem))] md:w-80' : 'invisible w-0',
          )}
        >
          <div className="flex h-full w-[min(22rem,calc(100vw-5rem))] flex-col md:w-80">
            <div className="flex items-center gap-2 border-b-2 border-border py-2 pr-2 pl-4">
              <h2 id="filters-title" className="m-0 flex-1 text-lg">
                {t('panels.filters')}
              </h2>
              <IconButton
                label={t('panels.closeFilters')}
                size="small"
                onClick={() => {
                  filters.onOpenChange(false)
                  document.getElementById('filters-toggle')?.focus()
                }}
                icon={<XIcon weight="bold" />}
              />
            </div>
            <div className="relative flex-1 overflow-y-auto p-4">{filters.content}</div>
          </div>
        </section>
      )}

      {/* Closed, the panel has zero width, is inert (out of focus) and, once the animation ends, invisible. */}
      <div
        data-part="tabpanel"
        data-id={current.id}
        id={PANEL_ID}
        role="tabpanel"
        aria-labelledby={`tab-${current.id}`}
        inert={!open}
        className={cn(
          'overflow-hidden border-border bg-card text-card-foreground transition-[width,visibility] duration-200 ease-out',
          'max-md:shadow-xl md:border-l-2',
          open ? 'w-[min(22rem,calc(100vw-5rem))] md:w-96' : 'invisible w-0',
        )}
      >
        <div className="flex h-full w-[min(22rem,calc(100vw-5rem))] flex-col md:w-96">
          <h2 data-part="title" className="m-0 border-b-2 border-border px-4 py-3 text-lg">
            {t(`panels.${current.id}`)}
          </h2>
          {/* relative: the sr-only (absolute) elements are contained here, without stretching the page. */}
          <div data-part="content" className="pager-viewport relative flex-1 overflow-y-auto p-4">
            {children}
          </div>
        </div>
      </div>
    </aside>
  )
}
