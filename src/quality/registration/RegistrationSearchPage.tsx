import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { formatNumber } from '../../lib/format'
import { TextField } from '../../puniui/components/ui/text-field'
import { useQuality } from '../context'
import { MIN_QUERY, searchRegistrations, worstCollections } from './search'
import { RegistrationItem } from './shared'

/** How many results the list shows (with the count of all). */
const RESULTS_SHOWN = 20

/**
 * Detalhamento por inscrição: the search by name or voter ID, over every registration. The query stays in the address
 * (?q=), so the back button from a registration returns to its results.
 */
export function RegistrationSearchPage() {
  const { t } = useTranslation('registration')
  const { data } = useQuality()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const found = useMemo(() => searchRegistrations(data ?? [], query, RESULTS_SHOWN), [data, query])
  const examples = useMemo(() => worstCollections(data ?? []), [data])
  const search = query ? `?${new URLSearchParams({ q: query })}` : undefined

  return (
    <section data-component="RegistrationSearchPage" aria-labelledby="RegistrationSearchPage-title" className="flex flex-col gap-4">
      <div>
        <h2 id="RegistrationSearchPage-title" className="m-0 text-lg font-bold">
          {t('title')}
        </h2>
        <p className="m-0 text-sm text-muted-foreground">{t('search.description')}</p>
      </div>
      <search className="max-w-xl">
        <TextField
          type="search"
          label={t('search.label')}
          placeholder={t('search.placeholder')}
          helperText={t('search.hint', { min: MIN_QUERY })}
          value={query}
          autoComplete="off"
          onChange={(event) => setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })}
        />
      </search>

      {found ? (
        <section aria-labelledby="registration-results" data-part="results" className="flex flex-col gap-2">
          <h3 id="registration-results" className="sr-only">
            {t('search.results')}
          </h3>
          <p className="m-0 text-sm text-muted-foreground" aria-live="polite">
            {t('search.count', { count: found.total, formatted: formatNumber(found.total), query: query.trim() })}
            {found.total > found.results.length && <> — {t('search.showing', { shown: found.results.length })}</>}
          </p>
          {found.results.length > 0 && (
            <ul className="m-0 list-none rounded-2xl border border-border bg-card px-3 py-0">
              {found.results.map((record) => (
                <RegistrationItem key={record.id} record={record} search={search} />
              ))}
            </ul>
          )}
        </section>
      ) : (
        examples.length > 0 && (
          <section aria-labelledby="registration-examples" data-part="examples" className="flex flex-col gap-2">
            <h3 id="registration-examples" className="m-0 text-base font-bold">
              {t('search.examples')}
            </h3>
            <ul className="m-0 list-none rounded-2xl border border-border bg-card px-3 py-0">
              {examples.map((record) => (
                <RegistrationItem key={record.id} record={record} />
              ))}
            </ul>
          </section>
        )
      )}
    </section>
  )
}
