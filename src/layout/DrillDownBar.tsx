import { useTranslation } from 'react-i18next'
import { breadcrumb } from '../map/drillDown'
import { Breadcrumbs } from '../puniui/components/ui/breadcrumbs'
import { useApp } from '../store/useApp'

/**
 * The drill-down bar below the header (screens 01 and 03): the "Brasil › Região › UF" trail, where each item goes back
 * to its level. Going down is done on the map, through the area popup.
 */
export function DrillDownBar() {
  const level = useApp((state) => state.level)
  const navigate = useApp((state) => state.navigate)
  const { t } = useTranslation()
  const items = breadcrumb(level)

  return (
    <section
      data-component="DrillDownBar"
      data-level={level.kind}
      aria-label={t('drillDown.label')}
      className="flex min-h-12 items-center border-b-2 border-border bg-card px-4 py-1.5"
    >
      <Breadcrumbs
        label={t('drillDown.track')}
        className="flex-1"
        // The href only identifies the item; navigation goes through the store, with buttons.
        items={items.map(({ label }, index) => ({ label, href: String(index) }))}
        renderLink={({ href, className, children }) => (
          <button type="button" className={`cursor-pointer ${className}`} onClick={() => navigate(items[Number(href)].level)}>
            {children}
          </button>
        )}
      />
    </section>
  )
}
