import Feature from 'ol/Feature'
import { boundingExtent } from 'ol/extent'
import { Point } from 'ol/geom'
import VectorLayer from 'ol/layer/Vector'
import type OlMap from 'ol/Map'
import { fromLonLat } from 'ol/proj'
import VectorSource from 'ol/source/Vector'
import { Circle, Icon, Stroke, Style } from 'ol/style'
import { useEffect, useState } from 'react'
import { useApp } from '../store/useApp'

/** Above every other layer (the office pins are at 100). */
const Z_INDEX = 120
/** Padding when fitting the zones: the right side leaves room for the panel tabs, the top for the pin height. */
const FIT_PADDING: [number, number, number, number] = [48 + 36, 128, 48, 48]
/** Length of one pulse (ms). */
const PULSE_CYCLE = 1800

type PinColors = { fill: string; text: string; border: string }

/** The pin (a 28 × 36 drop, tip at the bottom) with the order number. */
function pinSvg(order: number, { fill, text, border }: PinColors) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 28 36">
<path d="M14 35C14 35 2 21.5 2 13.5a12 12 0 0 1 24 0C26 21.5 14 35 14 35Z" fill="${fill}" stroke="${border}" stroke-width="2"/>
<text x="14" y="18" text-anchor="middle" font-family="Manrope, sans-serif" font-weight="800" font-size="${order > 9 ? 11 : 13}" fill="${text}">${order}</text>
</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** Pin colours from the secondary (amber) tokens: fill, number and border; the pulse uses the darker border. */
const pinColors = (): PinColors => ({
  fill: cssVar('--secondary'),
  text: cssVar('--secondary-foreground'),
  border: cssVar('--secondary-shadow') || cssVar('--background'),
})

/** A hex CSS colour with transparency. */
function withAlpha(color: string, alpha: number) {
  const hex = color.replace('#', '')
  const pairs = hex.length === 3 ? hex.split('').map((digit) => digit + digit) : (hex.match(/../g) ?? [])
  const [r, g, b] = pairs.map((pair) => parseInt(pair, 16))
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** The pulse: two rings growing from 6 to 30 px and fading, half a cycle apart; when still, a single ring. */
function pulseStyles(now: number, color: string, still: boolean) {
  const phases = still ? [0.45] : [(now % PULSE_CYCLE) / PULSE_CYCLE, ((now + PULSE_CYCLE / 2) % PULSE_CYCLE) / PULSE_CYCLE]
  return phases.map(
    (phase) =>
      new Style({
        image: new Circle({
          radius: 6 + 24 * phase,
          stroke: new Stroke({ color: withAlpha(color, still ? 0.5 : 0.9 * (1 - phase)), width: 3 }),
        }),
      }),
  )
}

/**
 * While the Análise tab is open, the layer with the zones of the highlighted person, above every other layer: one pin
 * per zone of the case's registrations, numbered in the order the zone first appears in the case (the same number as
 * each registration's tag). The first one pulses (drawn on the canvas just below the pins; with reduced motion, a still
 * ring). As soon as the layer shows up, or the case changes, the map fits its zones.
 */
export function useCaseZonesLayer(map: OlMap | undefined) {
  const zones = useApp((state) => state.highlightedZones)
  const visible = useApp((state) => state.panelOpen && state.tab === 'analysis')
  const pulsing = visible && zones.length > 0
  // A theme change updates the pin colours.
  const [colors, setColors] = useState(pinColors)
  const [pinSource] = useState(() => new VectorSource())
  const [pulseSource] = useState(() => new VectorSource())
  const [pinLayer] = useState(() => new VectorLayer({ source: pinSource, zIndex: Z_INDEX, properties: { id: 'case-zones' } }))
  const [pulseLayer] = useState(() => new VectorLayer({ source: pulseSource, zIndex: Z_INDEX - 1, properties: { id: 'case-zone-pulse' } }))

  useEffect(() => {
    if (!map) return
    map.addLayer(pulseLayer)
    map.addLayer(pinLayer)
    const observer = new MutationObserver(() => setColors(pinColors()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      observer.disconnect()
      map.removeLayer(pinLayer)
      map.removeLayer(pulseLayer)
    }
  }, [map, pinLayer, pulseLayer])

  useEffect(() => {
    pinSource.clear(true)
    pulseSource.clear(true)
    if (!visible || !zones.length) return
    // The first pin stays on top when they overlap.
    pinSource.addFeatures(
      zones.map(({ id, order, coordinate }) => {
        const pin = new Feature({ geometry: new Point(fromLonLat(coordinate)), zone: id, order })
        pin.setStyle(new Style({ image: new Icon({ src: pinSvg(order, colors), anchor: [0.5, 1] }), zIndex: zones.length - order }))
        return pin
      }),
    )
    pulseSource.addFeature(new Feature({ geometry: new Point(fromLonLat(zones[0].coordinate)) }))
  }, [pinSource, pulseSource, zones, visible, colors])

  // As soon as the layer shows up (or the case changes), fit the map to its zones.
  useEffect(() => {
    if (!map || !visible || !zones.length) return
    const extent = boundingExtent(zones.map(({ coordinate }) => fromLonLat(coordinate)))
    map.getView().fit(extent, { padding: FIT_PADDING, duration: 400, maxZoom: 12 })
  }, [map, zones, visible])

  // The animation: the pulse style reads the clock, and every frame marks the feature changed (OpenLayers reuses a
  // vector layer's drawing while nothing changes, so without `changed` the style would not run again).
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    pulseLayer.setStyle(() => pulseStyles(performance.now(), colors.border, still))
    if (still || !pulsing) return
    let frame = 0
    const tick = () => {
      for (const feature of pulseSource.getFeatures()) feature.changed()
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [pulseLayer, pulseSource, colors, pulsing])
}
