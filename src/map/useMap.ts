import Map from 'ol/Map'
import View from 'ol/View'
import { defaults as defaultControls, ScaleLine } from 'ol/control'
import TileLayer from 'ol/layer/Tile'
import XYZ from 'ol/source/XYZ'
import { useEffect, useRef, useState } from 'react'
import type { BaseMapId } from '../domain/types'
import i18n from '../i18n'
import { BASE_LAYERS, INITIAL_VIEW } from './config'

/**
 * Creates the OpenLayers map inside the `targetRef` element and disposes of it on unmount. The map lives outside React
 * (OpenLayers draws on the canvas); React only keeps the instance.
 */
export function useMap(baseLayer: BaseMapId) {
  const targetRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<Map>()

  useEffect(() => {
    const instance = new Map({
      target: targetRef.current!,
      // Zoom through the PuniUI buttons (MapControls); the attribution stays, as the providers require it.
      controls: defaultControls({ zoom: false, rotate: false }).extend([new ScaleLine()]),
      view: new View(INITIAL_VIEW),
    })
    setMap(instance)
    return () => {
      instance.setTarget(undefined)
    }
  }, [])

  useEffect(() => {
    if (!map) return
    const { url, attributions, maxZoom } = BASE_LAYERS[baseLayer]
    const layer = new TileLayer({ source: new XYZ({ url, attributions, maxZoom, crossOrigin: 'anonymous' }), properties: { base: true } })
    map.getLayers().insertAt(0, layer)
    return () => {
      map.removeLayer(layer)
    }
  }, [map, baseLayer])

  // A new language: render again, so the attribution (read on each render) follows it.
  useEffect(() => {
    if (!map) return
    const render = () => map.render()
    i18n.on('languageChanged', render)
    return () => i18n.off('languageChanged', render)
  }, [map])

  return { targetRef, map }
}
