import { MapTrifoldIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Empty } from '../puniui/components/ui/empty'

/** An address that is not a page: says so and leads back to the map. */
export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <main data-component="NotFoundPage" className="flex flex-1 items-center justify-center p-6">
      <Empty
        image={<MapTrifoldIcon size={48} weight="bold" aria-hidden="true" className="text-muted-foreground" />}
        description={
          <>
            <h1 className="m-0 text-xl font-bold text-foreground">{t('notFound.title')}</h1>
            <p className="m-0">{t('notFound.text')}</p>
          </>
        }
      >
        <Link to="/mapa" className="font-bold text-primary-ink underline">
          {t('notFound.link')}
        </Link>
      </Empty>
    </main>
  )
}
