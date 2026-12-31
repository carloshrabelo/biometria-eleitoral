import { useTranslation } from 'react-i18next'
import type { BaseMapId, BaseMap } from '../domain/types'
import { cn } from '../puniui/lib/utils'
import { baseMapThumbnail } from '../map/config'

type Props = { baseMaps: BaseMap[]; chosen: BaseMapId; onChange: (id: BaseMapId) => void }

/**
 * Mapa de fundo: switches the base layer of the OpenLayers map. Each option is a square with the base map's thumbnail
 * (a tile of Brazil) and the name over it; underneath it is a radio group, with the arrow keys.
 */
export function BaseMapPanel({ baseMaps, chosen, onChange }: Props) {
  const { t } = useTranslation(['map', 'common'])
  return (
    <fieldset data-component="BaseMapPanel" className="m-0 border-0 p-0">
      <legend className="sr-only">{t('common:panels.base')}</legend>
      {/* Three thumbnails per row. */}
      <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
        {baseMaps.map(({ id }) => {
          const checked = id === chosen
          const label = t(`baseMaps.${id}.label`)
          const description = t(`baseMaps.${id}.description`)
          return (
            <li key={id} data-part="option" data-id={id} data-checked={checked}>
              <label
                title={description}
                className={cn(
                  'relative block aspect-square cursor-pointer overflow-hidden rounded-xl border-2 bg-card text-xs font-semibold',
                  'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                  checked ? 'border-primary' : 'border-border hover:border-muted-foreground',
                )}
              >
                <input
                  type="radio"
                  name="mapa-de-fundo"
                  value={id}
                  checked={checked}
                  onChange={() => onChange(id)}
                  className="sr-only"
                  aria-describedby={`base-map-${id}`}
                />
                <img src={baseMapThumbnail(id)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
                {/* The name over the thumbnail, on a strip with the panel's background at 75% (follows the theme). */}
                <span
                  className={cn(
                    'absolute inset-x-0 bottom-0 truncate bg-card/75 px-1.5 py-1 text-card-foreground',
                    checked && 'font-extrabold',
                  )}
                >
                  {label}
                </span>
              </label>
              <span id={`base-map-${id}`} className="sr-only">
                {description}
              </span>
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}
