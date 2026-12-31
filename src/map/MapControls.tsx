import { ArrowsOutIcon, MagnifyingGlassPlusIcon, MinusIcon, PlusIcon } from '@phosphor-icons/react'
import type Map from 'ol/Map'
import { always } from 'ol/events/condition'
import DragBox from 'ol/interaction/DragBox'
import DragPan from 'ol/interaction/DragPan'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { IconButton } from '../puniui/components/ui/button'
import { ButtonGroup } from '../puniui/components/ui/button-group'

/**
 * Turns on zoom by area: dragging draws a rectangle and the map zooms to it (meanwhile, dragging does not move the
 * map). Turns itself off after the zoom, on Esc or on the button again.
 */
function useBoxZoom(map: Map | undefined, active: boolean, turnOff: () => void) {
  useEffect(() => {
    const target = map?.getTargetElement()
    if (!map || !active || !target) return
    const box = new DragBox({ condition: always })
    const drags = map
      .getInteractions()
      .getArray()
      .filter((interaction) => interaction instanceof DragPan)
    box.on('boxend', () => {
      map.getView().fit(box.getGeometry().getExtent(), { duration: 300 })
      turnOff()
    })
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && turnOff()
    for (const drag of drags) drag.setActive(false)
    map.addInteraction(box)
    target.style.cursor = 'crosshair'
    document.addEventListener('keydown', onKey)
    return () => {
      map.removeInteraction(box)
      for (const drag of drags) drag.setActive(true)
      target.style.cursor = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [map, active, turnOff])
}

/**
 * The controls in the map's top left corner, in two groups of joined buttons: the zoom (+, −) and the tools (zoom by
 * area and fit the current level's area).
 */
export function MapControls({ map, onFit }: { map?: Map; onFit: () => void }) {
  const { t } = useTranslation('map')
  const [areaZoom, setAreaZoom] = useState(false)
  const [turnOff] = useState(() => () => setAreaZoom(false))
  useBoxZoom(map, areaZoom, turnOff)

  const zoomBy = (delta: number) => {
    const view = map?.getView()
    const zoom = view?.getZoom()
    if (view && zoom !== undefined) view.animate({ zoom: zoom + delta, duration: 200 })
  }

  // Tool buttons have the 3D base on the bottom border (4 px); stacked vertically, only the last one keeps it.
  const attached = '[&>*:not(:last-child)]:border-b-2'
  return (
    <div data-component="MapControls" className="absolute top-4 left-4 z-10 flex flex-col gap-2">
      <ButtonGroup label={t('controls.zoom')} orientation="vertical" variant="tool" size="small" className={attached}>
        <IconButton label={t('controls.zoomIn')} onClick={() => zoomBy(1)} icon={<PlusIcon weight="bold" />} />
        <IconButton label={t('controls.zoomOut')} onClick={() => zoomBy(-1)} icon={<MinusIcon weight="bold" />} />
      </ButtonGroup>
      <ButtonGroup label={t('controls.tools')} orientation="vertical" variant="tool" size="small" className={attached}>
        <IconButton
          label={t('controls.areaZoom')}
          aria-pressed={areaZoom}
          title={t('controls.areaZoomHint')}
          onClick={() => setAreaZoom(!areaZoom)}
          icon={<MagnifyingGlassPlusIcon weight="bold" />}
        />
        <IconButton label={t('controls.fitLevel')} onClick={onFit} icon={<ArrowsOutIcon weight="bold" />} />
      </ButtonGroup>
    </div>
  )
}
