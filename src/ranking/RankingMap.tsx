import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import VectorLayer from 'ol/layer/Vector'
import { boundingExtent } from 'ol/extent'
import { fromLonLat } from 'ol/proj'
import VectorSource from 'ol/source/Vector'
import { Circle, Fill, Stroke, Style, Text } from 'ol/style'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { officeName } from '../i18n/places'
import { formatNumber } from '../lib/format'
import { useMap } from '../map/useMap'
import { useApp } from '../store/useApp'

/** A zone on the ranking map: which, where it is, how many cases and, among the first ones, its place in the ranking. */
export type RankedZone = {
  zoneId: string
  stateAbbr: string
  zoneNumber: number
  municipality: string
  lon: number
  lat: number
  cases: number
  rank?: number
}

// The colours of the Duplicidades layer; the ranked zones stand out in a darker red, with their number.
const DOT = new Fill({ color: 'rgba(217, 0, 0, 0.35)' })
const DOT_STROKE = new Stroke({ color: 'rgba(217, 0, 0, 0.8)', width: 1 })
const RANKED = new Fill({ color: '#9b1c1c' })
const WHITE = new Stroke({ color: '#ffffff', width: 2 })

const styleOf = (zone: RankedZone, largest: number) =>
  zone.rank
    ? new Style({
        zIndex: 100 - zone.rank,
        image: new Circle({ radius: 13, fill: RANKED, stroke: WHITE }),
        text: new Text({ text: String(zone.rank), font: 'bold 12px sans-serif', fill: new Fill({ color: '#ffffff' }) }),
      })
    : new Style({ image: new Circle({ radius: 2 + 8 * Math.sqrt(zone.cases / largest), fill: DOT, stroke: DOT_STROKE }) })

/**
 * Where the cases are: every zone with cases as a dot sized by how many, and the first zones of the ranking numbered as
 * in the table. Hovering a dot shows the zone; clicking it calls `onSelect`.
 */
export function RankingMap({ zones, onSelect }: { zones: RankedZone[]; onSelect: (zoneId: string) => void }) {
  const { t } = useTranslation('reports')
  const baseMap = useApp((state) => state.baseMap)
  const { targetRef, map } = useMap(baseMap)
  const [tip, setTip] = useState<{ x: number; y: number; zone: RankedZone }>()

  useEffect(() => {
    if (!map || !zones.length) return
    const largest = Math.max(...zones.map(({ cases }) => cases))
    const features = zones.map((zone) => {
      const feature = new Feature({ geometry: new Point(fromLonLat([zone.lon, zone.lat])), zone })
      feature.setStyle(styleOf(zone, largest))
      return feature
    })
    const layer = new VectorLayer({ source: new VectorSource({ features }) })
    map.addLayer(layer)
    // Frames the ranked zones (all the zones, if none is ranked).
    const ranked = zones.filter(({ rank }) => rank)
    const extent = boundingExtent((ranked.length ? ranked : zones).map(({ lon, lat }) => fromLonLat([lon, lat])))
    map.getView().fit(extent, { padding: [40, 40, 40, 40], maxZoom: 7 })

    const zoneAt = (pixel: number[]) =>
      map.forEachFeatureAtPixel(pixel, (feature) => feature.get('zone') as RankedZone | undefined, {
        layerFilter: (candidate) => candidate === layer,
      })
    const onMove = map.on('pointermove', (event) => {
      const zone = zoneAt(event.pixel)
      const target = map.getTargetElement()
      if (target) target.style.cursor = zone ? 'pointer' : ''
      setTip(zone && { x: event.pixel[0], y: event.pixel[1], zone })
    })
    const onClick = map.on('click', (event) => {
      const zone = zoneAt(event.pixel)
      if (zone) onSelect(zone.zoneId)
    })
    return () => {
      map.removeLayer(layer)
      map.un('pointermove', onMove.listener)
      map.un('click', onClick.listener)
    }
  }, [map, zones, onSelect])

  return (
    <div data-component="RankingMap" className="relative h-80 overflow-hidden rounded-2xl border-2 border-border sm:h-96">
      {/* The dots are for the mouse: the table Zonas eleitorais has the same zones, and its "Ver no mapa" does what a click
      does. Not aria-hidden: the attribution button inside takes the focus. */}
      <div ref={targetRef} className="size-full" />
      {tip && (
        <div
          data-part="tooltip"
          aria-hidden="true"
          className="pointer-events-none absolute z-10 rounded-xl border-2 border-border bg-popover px-3 py-2 text-xs text-popover-foreground"
          style={{ left: tip.x + 12, top: tip.y + 12 }}
        >
          <strong className="block">
            {tip.zone.rank ? `${t('ranking.map.rank', { rank: tip.zone.rank })} · ` : ''}
            {tip.zone.stateAbbr} · {officeName({ number: tip.zone.zoneNumber, municipality: tip.zone.municipality })}
          </strong>
          {t('ranking.map.cases', { count: tip.zone.cases, formatted: formatNumber(tip.zone.cases) })}
        </div>
      )}
    </div>
  )
}
