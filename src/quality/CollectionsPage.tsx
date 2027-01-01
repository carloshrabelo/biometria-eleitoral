import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { QualityRecord } from '../data/qualityRecords'
import {
  goodFingers,
  GOOD_FINGERS_NEEDED,
  QUALITY_THRESHOLD,
  QUALITY_VERDICT_ORDER,
  type QualityVerdict,
  qualityVerdictLabel,
} from '../domain/biometrics'
import { formatNumber } from '../lib/format'
import { Pagination } from '../puniui/components/ui/pagination'
import { Select } from '../puniui/components/ui/select'
import { usePageFilters } from '../store/usePageFilters'
import { CollectionCard } from './CollectionCard'
import { useQuality } from './context'
import { pageLabels } from './format'

const GALLERY_PAGE_SIZE = 12

/** How bad a collection is, to show the worst first: the face and the good fingerprints, each against its threshold. */
const badness = (record: QualityRecord) =>
  Math.max(0, QUALITY_THRESHOLD.face - record.quality.face) + 10 * Math.max(0, GOOD_FINGERS_NEEDED - goodFingers(record.quality))

/** The Qualidade collections: each registration's face and fingerprints as good as their scores, the worst first. */
export function CollectionsPage() {
  const { t } = useTranslation('reports')
  const { records } = useQuality()
  const [filters, setFilters] = usePageFilters<{ verdict: QualityVerdict | '' }>('quality-collections', { verdict: '' })
  const [galleryPage, setGalleryPage] = useState(1)
  const change = (patch: { verdict: QualityVerdict | '' }) => {
    setFilters(patch)
    setGalleryPage(1)
  }
  const collections = useMemo(
    () => records.filter((record) => !filters.verdict || record.verdict === filters.verdict).sort((a, b) => badness(b) - badness(a)),
    [records, filters.verdict],
  )
  const galleryPages = Math.max(1, Math.ceil(collections.length / GALLERY_PAGE_SIZE))
  const galleryCurrent = Math.min(galleryPage, galleryPages)
  const cards = collections.slice((galleryCurrent - 1) * GALLERY_PAGE_SIZE, galleryCurrent * GALLERY_PAGE_SIZE)

  return (
    <div data-component="CollectionsPage" className="flex flex-col gap-8">
      <section aria-labelledby="collections" data-part="gallery" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="collections" className="m-0 text-lg font-bold">
              {t('quality.gallery.title')}
            </h2>
            <p className="m-0 text-sm text-muted-foreground">{t('quality.gallery.description')}</p>
          </div>
          <div className="w-56">
            <Select
              label={t('quality.gallery.filter')}
              value={filters.verdict}
              onChange={(verdict) => change({ verdict })}
              options={[
                { value: '' as const, label: t('quality.gallery.all') },
                ...QUALITY_VERDICT_ORDER.map((verdict) => ({ value: verdict, label: qualityVerdictLabel(verdict) })),
              ]}
            />
          </div>
        </div>
        <p className="m-0 text-sm text-muted-foreground" aria-live="polite">
          {t('quality.gallery.count', { count: collections.length, formatted: formatNumber(collections.length) })}
        </p>
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
          {cards.map((record) => (
            <li key={record.id}>
              <CollectionCard record={record} />
            </li>
          ))}
        </ul>
        {galleryPages > 1 && (
          <Pagination
            className="self-center"
            count={galleryPages}
            page={galleryCurrent}
            onChange={setGalleryPage}
            label={t('quality.gallery.pagination')}
            getItemLabel={pageLabels}
          />
        )}
      </section>
    </div>
  )
}
