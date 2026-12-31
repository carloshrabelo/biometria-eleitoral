import { MapTrifoldIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { Empty } from '../puniui/components/ui/empty'

/** An address that is not a page: says so and leads back to the map. */
export function NotFoundPage() {
  return (
    <main data-component="NotFoundPage" className="flex flex-1 items-center justify-center p-6">
      <Empty
        image={<MapTrifoldIcon size={48} weight="bold" aria-hidden="true" className="text-muted-foreground" />}
        description={
          <>
            <h1 className="m-0 text-xl font-bold text-foreground">Página não encontrada</h1>
            <p className="m-0">O endereço não corresponde a uma página do sistema.</p>
          </>
        }
      >
        <Link to="/mapa" className="font-bold text-primary-ink underline">
          Ir para o mapa
        </Link>
      </Empty>
    </main>
  )
}
