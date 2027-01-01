import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useMatch } from 'react-router'
import { useQualityRecords } from '../api/hooks'
import { GOOD_FINGERS_NEEDED, QUALITY_THRESHOLD } from '../domain/biometrics'
import { placeName } from '../i18n/places'
import { REGIONS, STATES } from '../map/drillDown'
import { Select } from '../puniui/components/ui/select'
import { Skeleton } from '../puniui/components/ui/skeleton'
import { usePageFilters } from '../store/usePageFilters'
import type { QualityContext, QualityFilters } from './context'

/** The Qualidade sections, in the section bar: the path under /qualidade and the text key. */
const SECTIONS = [
  { to: '', key: 'overview' },
  { to: 'comparativo', key: 'comparison' },
  { to: 'excecoes', key: 'exceptions' },
  { to: 'evolucao', key: 'evolution' },
  { to: 'coletas', key: 'collections' },
  { to: 'inscricao', key: 'registration' },
] as const

const NO_FILTERS: QualityFilters = { region: '', state: '' }

/**
 * The Qualidade da biometria module: the title, the section bar, the region and state filters (shared by the sections;
 * the Inscrição search has none) and the section, which gets the records through the outlet context.
 */
export function QualityLayout() {
  const { t } = useTranslation('reports')
  const { data, loading } = useQualityRecords()
  const [saved, setFilters] = usePageFilters('quality', NO_FILTERS)
  // Only the keys of this version (an older one kept more).
  const filters = { region: saved.region ?? '', state: saved.state ?? '' }
  const searching = useMatch('/qualidade/inscricao/*')

  const records = useMemo(
    () =>
      (data ?? []).filter(
        (record) => (!filters.region || record.regionId === filters.region) && (!filters.state || record.stateId === filters.state),
      ),
    [data, filters.region, filters.state],
  )
  const states = STATES.filter((state) => !filters.region || state.region === filters.region).sort((a, b) => a.abbr.localeCompare(b.abbr))
  const context: QualityContext = { data, records, loading, filters }

  return (
    <main data-component="QualityLayout" className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6">
        <header className="flex flex-col gap-1">
          <h1 className="m-0 text-2xl font-bold">{t('quality.title')}</h1>
          <p className="m-0 text-sm text-muted-foreground">
            {t('quality.description', { face: QUALITY_THRESHOLD.face, finger: QUALITY_THRESHOLD.finger, fingers: GOOD_FINGERS_NEEDED })}
          </p>
        </header>

        {/* The sections: a bar of links (the current one marked), scrolling sideways on a phone. */}
        <nav aria-label={t('quality.sections.label')} className="-mx-1 overflow-x-auto border-b-2 border-border">
          <ul className="m-0 flex list-none gap-1 p-0 px-1">
            {SECTIONS.map(({ to, key }) => (
              <li key={key} className="flex-none">
                <NavLink
                  to={to ? `/qualidade/${to}` : '/qualidade'}
                  end={!to}
                  className="-mb-0.5 inline-block border-b-2 border-transparent px-3 py-2 text-sm font-bold text-muted-foreground no-underline hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:text-primary-ink"
                >
                  {t(`quality.sections.${key}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {!searching && (
          <div data-part="filters" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              label={t('quality.filters.region')}
              value={filters.region}
              onChange={(region) => setFilters({ region, state: '' })}
              options={[
                { value: '', label: t('quality.filters.all') },
                ...REGIONS.map((region) => ({ value: region.id, label: placeName({ kind: 'region', id: region.id, name: region.name }) })),
              ]}
            />
            <Select
              label={t('quality.filters.state')}
              value={filters.state}
              onChange={(state) => setFilters({ ...filters, state })}
              options={[{ value: '', label: t('quality.filters.all') }, ...states.map((state) => ({ value: state.id, label: state.abbr }))]}
            />
          </div>
        )}

        {loading && !data ? (
          <div data-part="loading" aria-hidden="true" className="flex flex-col gap-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : (
          <Outlet context={context} />
        )}
      </div>
    </main>
  )
}
