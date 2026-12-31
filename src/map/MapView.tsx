import type { FeatureLike } from 'ol/Feature'
import GeoJSON from 'ol/format/GeoJSON'
import HeatmapLayer from 'ol/layer/Heatmap'
import VectorLayer from 'ol/layer/Vector'
import { formatNumber } from '../lib/format'
import Cluster from 'ol/source/Cluster'
import { createEmpty, extend, getCenter, isEmpty } from 'ol/extent'
import { fromLonLat } from 'ol/proj'
import type MapBrowserEvent from 'ol/MapBrowserEvent'
import VectorSource from 'ol/source/Vector'
import { MultiPolygon, Point, Polygon } from 'ol/geom'
import Feature from 'ol/Feature'
import { Circle, Fill, Stroke, Style, Text } from 'ol/style'
import type OlMap from 'ol/Map'
import Overlay from 'ol/Overlay'
import Control from 'ol/control/Control'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CLUSTER_COLOR, HEAT_GRADIENT } from '../domain/offices'
import { layerAtLevel } from '../domain/filters'
import type { LayerId } from '../domain/types'
import { useApp } from '../store/useApp'
import {
  type Classification,
  classify,
  KEEP_COLOR,
  REENROLL_COLOR,
  isReenrollmentLayer,
  LAYER_INDICATOR,
  INDICATORS,
  type ItemNsdp,
  buildNsdp,
  type Nsdp,
  totalsFromGroups,
} from '../domain/reenrollment'
import type { ReportRow } from '../data/schema'
import { useLevelReport, useOffices } from '../api/hooks'
import { Spinner } from '../puniui/components/ui/spinner'
import { classifyOccurrences, zoneSlices } from '../domain/duplicates'
import { AreaPopup } from './AreaPopup'
import { type Area, type Office, enter, type Level, canEnter, type Region, goUp, type State, STATES } from './drillDown'
import regioesGeo from './geo/regions.geo.json'
import ufsGeo from './geo/ufs.geo.json'
import { MapControls } from './MapControls'
import { useCaseZonesLayer } from './useCaseZonesLayer'
import { useMap } from './useMap'

type Rgb = [number, number, number]
type Colors = { primary: Rgb; text: Rgb; halo: Rgb }

/** Any colour CSS accepts (hex, oklch…) as RGB, by painting one pixel: the OpenLayers canvas wants rgba. */
function rgb(color: string): Rgb {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}

/** The colours of the current theme (light or dark), read from the CSS variables. */
function themeColors(): Colors {
  const style = getComputedStyle(document.documentElement)
  const cssVar = (name: string) => rgb(style.getPropertyValue(name).trim())
  return {
    primary: cssVar('--primary-ink'),
    text: cssVar('--foreground'),
    halo: cssVar('--background'),
  }
}

const rgba = ([r, g, b]: Rgb, alfa = 1) => `rgba(${r}, ${g}, ${b}, ${alfa})`

const geoJson = new GeoJSON({ featureProjection: 'EPSG:3857' })
const read = (geo: object) => new VectorSource({ features: geoJson.readFeatures(geo) })

/** Right padding when fitting: the side panel tabs sit over the map (5rem), plus some slack. */
const TABS_SPACE = 128
/** How far a click on a cluster of offices zooms in. */
const CLUSTER_MAX_ZOOM = 18
/** The distance (px) at which offices merge into a cluster. */
const CLUSTER_DISTANCE = 48

/** `outline`: only the border, with no fill or label (the open state, below the municipalities). */
/** `open`: the drilled-down state, with the fill from before the layers and the strong border. */
type Highlight = 'normal' | 'current' | 'outline' | 'open'

/** A point inside the area's largest polygon, so the label shows once (regions have islands). A point is its own. */
function labelPoint(geometry: ReturnType<FeatureLike['getGeometry']>) {
  if (geometry instanceof Point) return geometry
  if (geometry instanceof Polygon) return geometry.getInteriorPoint()
  if (!(geometry instanceof MultiPolygon)) return undefined
  const polygons = geometry.getPolygons()
  const largest = polygons.reduce((a, b) => (b.getArea() > a.getArea() ? b : a))
  return new Point(largest.getInteriorPoint().getCoordinates().slice(0, 2))
}

function styleOf(feature: FeatureLike, colors: Colors, highlight: Highlight, hover: boolean, label?: string, size = 13) {
  const color = colors.primary
  // No colour of its own: the legend layers below paint the shapes. The near-transparent fill keeps it clickable.
  const fill = { normal: 0.001, current: 0.4, outline: 0, open: 0.12 }[highlight] + (hover ? 0.25 : 0)
  const width = { normal: 1.5, current: 3, outline: 3, open: 3 }[highlight]
  const area = new Style({
    fill: highlight === 'outline' ? undefined : new Fill({ color: rgba(color, fill) }),
    stroke: new Stroke({ color: rgba(color), width }),
  })
  if (!label) return area
  const text = new Style({
    geometry: labelPoint(feature.getGeometry()),
    text: new Text({
      text: label,
      font: `700 ${size}px Manrope, sans-serif`,
      fill: new Fill({ color: rgba(colors.text) }),
      stroke: new Stroke({ color: rgba(colors.halo), width: 3 }),
      overflow: true,
    }),
  })
  return [area, text]
}

/** Gap between the popup and the map edges; on the right, plus the width of the panel tabs (5rem). */
const MARGIN = 16
const TABS = 80

/** Moves the map so the popup fits the free part (without the tabs on the right); if it cannot, shows its start. */
function bringInside(map: OlMap, popup: HTMLElement) {
  const target = map.getTargetElement()
  const view = map.getView()
  const center = view.getCenter()
  const resolution = view.getResolution()
  if (!target || !center || !resolution) return
  const box = popup.getBoundingClientRect()
  const mapBox = target.getBoundingClientRect()
  const limits = {
    left: mapBox.left + MARGIN,
    right: mapBox.right - TABS - MARGIN,
    top: mapBox.top + MARGIN,
    bottom: mapBox.bottom - MARGIN,
  }
  const dx = box.left < limits.left ? box.left - limits.left : Math.max(0, box.right - limits.right)
  const dy = box.top < limits.top ? box.top - limits.top : Math.max(0, box.bottom - limits.bottom)
  // Wider than the space: align to the left.
  const adjustX = box.width > limits.right - limits.left ? box.left - limits.left : dx
  if (adjustX === 0 && dy === 0) return
  view.animate({ center: [center[0] + adjustX * resolution, center[1] - dy * resolution], duration: 250 })
}

/**
 * The office pin: a circle with the zone number, larger on hover or when selected. `compact` (country and region): a
 * small dot, without the number, so it does not cover the areas.
 */
function officeStyle(office: Office, colors: Colors, highlight: boolean, compact = false) {
  const image = new Circle({
    radius: compact ? (highlight ? 6 : 4) : highlight ? 13 : 10,
    fill: new Fill({ color: rgba(colors.primary) }),
    stroke: new Stroke({ color: rgba(colors.halo), width: compact ? 1 : 2 }),
  })
  if (compact) return new Style({ image, zIndex: highlight ? 2 : 1 })
  return new Style({
    image,
    text: new Text({
      text: String(office.number),
      font: '800 10px Manrope, sans-serif',
      fill: new Fill({ color: rgba(colors.halo) }),
    }),
    // Pins above the municipality labels.
    zIndex: highlight ? 2 : 1,
  })
}

/** How much a plurality (3 or more registrations) weighs on the heat map, against 1 for a duplicate. */
const PLURALITY_WEIGHT = 3
/** The zone's heat map score: its occurrences, with pluralities weighing more. */
const heatScore = ({ duplicates, pluralities }: Pick<Office, 'duplicates' | 'pluralities'>) => duplicates + PLURALITY_WEIGHT * pluralities

/**
 * The radius of the zone's pie: 10 to 28 px, by the square root of the count relative to the state's largest zone (the
 * size follows Recadastrar).
 */
const pieRadius = (value: number, largest: number) => 10 + 18 * Math.sqrt(largest > 0 ? Math.max(0, Math.min(1, value / largest)) : 0)

/** The tooltip of a zone's pie: where the pointer is (px in the map), the zone, the layer and the slices. */
type PieTip = { x: number; y: number; zone: string; layer: string; slices: { color: string; value: number; label: string }[] }

/** A zone's pie: the slices in the legend colours, with a light border. Drawn by hand on the OpenLayers canvas. */
function pieStyle(slices: { color: string; value: number }[], radius: number, halo: Rgb) {
  const total = slices.reduce((sum, { value }) => sum + value, 0)
  const draw = (coordinates: unknown, { context, pixelRatio }: { context: CanvasRenderingContext2D; pixelRatio: number }) => {
    const [x, y] = coordinates as [number, number]
    const r = radius * pixelRatio
    let start = -Math.PI / 2
    for (const { color, value } of slices) {
      if (value <= 0 || total <= 0) continue
      const end = start + (value / total) * Math.PI * 2
      context.beginPath()
      context.moveTo(x, y)
      context.arc(x, y, r, start, end)
      context.closePath()
      context.fillStyle = color
      context.fill()
      start = end
    }
    context.beginPath()
    context.arc(x, y, r, 0, Math.PI * 2)
    context.lineWidth = 2 * pixelRatio
    context.strokeStyle = rgba(halo)
    context.stroke()
  }
  return new Style({ renderer: draw, hitDetectionRenderer: draw })
}

/** The cluster of offices: a green circle with the count, larger the more offices (logarithmic scale). */
function clusterStyle(count: number, colors: Colors) {
  return new Style({
    image: new Circle({
      radius: 11 + 4 * Math.log2(count),
      fill: new Fill({ color: CLUSTER_COLOR }),
      stroke: new Stroke({ color: rgba(colors.halo), width: 2 }),
    }),
    text: new Text({ text: String(count), font: '800 11px Manrope, sans-serif', fill: new Fill({ color: '#0b3d22' }) }),
  })
}

/** The offices in a cluster (the cluster feature keeps its members in `features`). */
const members = (feature: FeatureLike) => feature.get('features') as Feature[] | undefined

/** Is the office at the level? In the country, all of them; in a region, those of its states; in a state, its own. */
function officeAtLevel(office: Office, level: Level) {
  if (level.kind === 'country') return true
  if (level.kind === 'state') return office.stateId === level.state.id
  return STATES.find(({ id }) => id === office.stateId)?.region === level.region.id
}

/** The feature's area: its properties, without the geometry (which does not go to the store). */
function area(feature: FeatureLike) {
  const properties: Record<string, unknown> = { ...feature.getProperties() }
  delete properties.geometry
  return properties as Area
}
const keyOf = (a: Area) => `${a.kind}-${a.id}`

type ThematicLayer = Exclude<LayerId, 'offices'>
const THEMATIC_LAYERS: ThematicLayer[] = ['face-or-fingerprint', 'face-and-fingerprint', 'face-only', 'fingerprint-only', 'duplicates']

type MapLayers = {
  regions: VectorLayer
  states: VectorLayer
  offices: VectorLayer
  /** The clustered offices and the heat map: the other displays of the offices layer. */
  clustered: VectorLayer
  heat: HeatmapLayer
  /** The copies of the current level's shapes, one per thematic layer of the legend. */
  thematic: Record<ThematicLayer, VectorLayer>
}

/** Is the area at the current level? (The others are hidden; offices have their own layer.) */
function atLevel(target: Area, level: Level) {
  if (target.kind === 'region') return level.kind === 'country'
  if (target.kind === 'state') return level.kind === 'region' && level.region.id === target.region
  // In a state, the layers copy the electoral zones (pies), not the municipalities.
  return target.kind === 'office' && level.kind === 'state'
}

/**
 * The order on the map: the thematic layers in legend order (the first on top) below the outlines; in a state, the pies
 * above the state's shape; on top, the offices.
 */
const Z = { outlines: 50, pies: 90, offices: 100 }

/** Fits the level's area: the country, the region or the open state. */
function fitLevel(map: OlMap, layers: MapLayers, level: Level, duration: number) {
  const target =
    level.kind === 'country'
      ? layers.regions.getSource()?.getExtent()
      : (level.kind === 'region' ? search(layers, 'region', level.region.id) : search(layers, 'state', level.state.id))
          ?.getGeometry()
          ?.getExtent()
  if (target) map.getView().fit(target, { padding: [48, TABS_SPACE, 48, 48], duration })
}

/** Redraws every layer (the styles read the state at draw time). */
function redraw({ thematic, ...rest }: MapLayers) {
  for (const layer of [...Object.values(rest), ...Object.values(thematic)]) layer.changed()
}

/** The area's feature, in the layer for its kind. */
function search(layers: MapLayers, kind: Area['kind'], id: string) {
  const layer = { region: layers.regions, state: layers.states, office: layers.offices }[kind]
  return layer
    .getSource()
    ?.getFeatures()
    .find((feature) => area(feature).id === id)
}

/**
 * The map with the drill down: in the country, the regions; in a region, only its states; in a state, only its
 * municipalities, with the electoral offices as points on top, filtered by the Filtros panel (areas outside the level
 * are hidden). The legend layers are copies of the level's shapes, painted by class, with the legend's visibility and
 * opacity. Clicking an office opens the Análise tab with it, instead of the popup. The state comes from the store
 * (src/store/useApp.ts). Clicking an area opens the popup (screen 01), which drills down and up; each level change fits
 * the area.
 */
export function MapView() {
  const baseMap = useApp((state) => state.baseMap)
  const legend = useApp((state) => state.layers)
  const level = useApp((state) => state.level)
  const selected = useApp((state) => state.selected)
  const office = useApp((state) => state.office)
  const navigate = useApp((state) => state.navigate)
  const selectArea = useApp((state) => state.selectArea)
  const framing = useApp((state) => state.framing)
  const { targetRef, map } = useMap(baseMap)
  useCaseZonesLayer(map)
  const state = useRef({
    level,
    hover: undefined as string | undefined,
    selected: undefined as string | undefined,
    office: undefined as string | undefined,
    colors: undefined as Colors | undefined,
    legend,
    /** The choropleth classes of each indicator at the upper levels. */
    classes: new Map<keyof Nsdp, Classification>(),
    /** The heat map's reference for weight 1: the 90th percentile of the scores of zones with occurrences. */
    heatReference: 0,
    /** The choropleth classes of occurrences (Duplicidades layer) at the upper levels. */
    occurrences: undefined as Classification | undefined,
    /** In a state, each zone's nsdp items, by indicator, and the largest count to re-enroll (the pie radius); and each
     * zone's row in the report, with the largest number of occurrences. */
    zones: undefined as
      | {
          byKey: Record<keyof Nsdp, Map<string, ItemNsdp>>
          largest: Record<keyof Nsdp, number>
          rows: Map<string, ReportRow>
          largestOccurrences: number
        }
      | undefined,
  })
  const [layers, setLayers] = useState<MapLayers>()
  const [pieTip, setPieTip] = useState<PieTip>()
  const [popup] = useState(() => document.createElement('div'))
  const [controls] = useState(() => document.createElement('div'))
  const overlay = useRef<Overlay>(undefined)

  // The level's offices and report come from the requests, already filtered (fetched again on every filter change).
  const { data: countryOffices, loading: loadingOffices } = useOffices()
  const { data: report, loading: loadingReport } = useLevelReport(level)
  // The level's offices: the pins, the clusters and the heat.
  useEffect(() => {
    const scores = (countryOffices ?? [])
      .map(({ office }) => heatScore(office))
      .filter((score) => score > 0)
      .sort((a, b) => a - b)
    state.current.heatReference = scores[Math.floor(scores.length * 0.9)] ?? 0
  }, [countryOffices])
  const officePins = useMemo(
    () =>
      (countryOffices ?? [])
        .filter(({ office }) => officeAtLevel(office, level))
        .map(({ office, coordinate }) => new Feature({ ...office, geometry: new Point(fromLonLat(coordinate)) })),
    [countryOffices, level],
  )
  // A single source whose features change on each level: the heat map (WebGL) stays bound to the source it was created
  // with, and swapping the source left it with the previous level's points.
  const [officesSource] = useState(() => new VectorSource())
  useEffect(() => {
    officesSource.clear(true)
    officesSource.addFeatures(officePins)
  }, [officesSource, officePins])

  // The layers and the popup overlay, once per map. The styles read `state` on every draw.
  useEffect(() => {
    if (!map) return
    state.current.colors = themeColors()
    const highlightOf = (a: Area, defaults: Highlight): Highlight => (state.current.selected === keyOf(a) ? 'current' : defaults)
    const isHovered = (a: Area) => state.current.hover === keyOf(a)

    const regions = new VectorLayer({
      source: read(regioesGeo),
      style: (feature) => {
        const { level: current, colors } = state.current
        const region = area(feature) as Region
        // After the drill down, the regions are hidden: the region's states take its place.
        if (current.kind !== 'country') return undefined
        return styleOf(feature, colors!, highlightOf(region, 'normal'), isHovered(region), region.name)
      },
    })
    const states = new VectorLayer({
      source: read(ufsGeo),
      style: (feature) => {
        const { level: current, colors } = state.current
        const stateArea = area(feature) as State
        if (current.kind === 'country' || current.region.id !== stateArea.region) return undefined
        if (current.kind === 'region')
          return styleOf(feature, colors!, highlightOf(stateArea, 'normal'), isHovered(stateArea), stateArea.abbr)
        // In a state, only it stays, with the fill from before; the others are hidden.
        return current.state.id === stateArea.id ? styleOf(feature, colors!, 'open', false) : undefined
      },
    })
    const offices = new VectorLayer({
      source: officesSource,
      zIndex: Z.offices,
      style: (feature) => {
        const office = area(feature) as Office
        const inAnalysis = state.current.office === keyOf(office)
        return officeStyle(office, state.current.colors!, inAnalysis || isHovered(office), state.current.level.kind !== 'state')
      },
    })
    // Clustering: a cluster with more than one office is the green circle; with only one, its pin.
    const clustered = new VectorLayer({
      zIndex: Z.offices,
      visible: false,
      source: new Cluster({ distance: CLUSTER_DISTANCE, source: officesSource }),
      style: (feature) => {
        const inside = members(feature) ?? []
        if (inside.length !== 1) return clusterStyle(inside.length, state.current.colors!)
        const office = area(inside[0]) as Office
        const highlight = state.current.office === keyOf(office) || isHovered(office)
        return officeStyle(office, state.current.colors!, highlight, state.current.level.kind !== 'state')
      },
    })
    const heat = new HeatmapLayer({
      source: officesSource,
      zIndex: Z.offices,
      visible: false,
      radius: 18,
      blur: 22,
      gradient: HEAT_GRADIENT,
      // The density is of occurrences, with pluralities weighing more (`heatScore`). The weight reaches 1 at the zones'
      // 90th percentile (by the maximum, 316, the others would vanish) and grows by the square root, so zones with few
      // occurrences show up. Zones without occurrences weigh nothing.
      weight: (feature) => {
        const reference = state.current.heatReference
        const score = heatScore({
          duplicates: Number(feature.get('duplicates') ?? 0),
          pluralities: Number(feature.get('pluralities') ?? 0),
        })
        return reference > 0 ? Math.sqrt(Math.min(1, score / reference)) : 0
      },
    })
    for (const layer of [regions, states]) layer.setZIndex(Z.outlines)
    // Each thematic layer paints the level's shapes in its class colours (no border: the outlines' border is enough).
    /**
     * The pie of a zone on a thematic layer (at state level): its slices, with labels, and its radius. Re-enrollment
     * layers: re-enroll or not; Duplicidades: duplicates and pluralities, sized by the occurrences.
     */
    const pieOf = (id: (typeof THEMATIC_LAYERS)[number], zoneId: string) => {
      const zones = state.current.zones
      if (!zones) return undefined
      if (isReenrollmentLayer(id)) {
        const indicator = LAYER_INDICATOR[id]
        const item = zones.byKey[indicator].get(zoneId)
        if (!item) return undefined
        const slices = [
          { color: REENROLL_COLOR, value: item.reenroll, label: 'Recadastrar' },
          { color: KEEP_COLOR, value: item.keep, label: 'Não recadastrar' },
        ]
        return { slices, radius: pieRadius(item.reenroll, zones.largest[indicator]) }
      }
      const row = zones.rows.get(zoneId)
      if (!row?.duplicates.occurrences) return undefined
      return { slices: zoneSlices(row), radius: pieRadius(row.duplicates.occurrences, zones.largestOccurrences) }
    }
    const thematic = Object.fromEntries(
      THEMATIC_LAYERS.map((id) => [
        id,
        new VectorLayer({
          style: (feature) => {
            const target = area(feature)
            const { level: current, legend: legendLayers, colors } = state.current
            const items = legendLayers.find((layer) => layer.id === id)?.items
            if (!items || !atLevel(target, current)) return undefined
            // In a state, the copy of the electoral zone is a pie (only those passing the filters come in the request).
            if (target.kind === 'office') {
              const pie = pieOf(id, target.id)
              return pie && pieStyle(pie.slices, pie.radius, colors!.halo)
            }
            // At the upper levels, the choropleth: the re-enrollment layers by Jenks classes of the percentage.
            const color = isReenrollmentLayer(id)
              ? (() => {
                  const classification = state.current.classes.get(LAYER_INDICATOR[id])
                  const classIndex = classification?.classOf.get(target.id)
                  return classIndex === undefined ? undefined : classification?.items[classIndex]?.color
                })()
              : (() => {
                  const classification = state.current.occurrences
                  const classIndex = classification?.classOf.get(target.id)
                  return classIndex === undefined ? undefined : classification?.items[classIndex]?.color
                })()
            return color ? new Style({ fill: new Fill({ color }) }) : undefined
          },
        }),
      ]),
    ) as Record<ThematicLayer, VectorLayer>
    const allLayers = [regions, states, offices, clustered, heat]
    for (const layer of [...Object.values(thematic), ...allLayers]) map.addLayer(layer)

    // The zoom controls go into the map as a Control: they sit in the same container as the overlays, and the popup
    // (z-20) goes over them.
    const controller = new Control({ element: controls })
    map.addControl(controller)
    const newOverlay = new Overlay({
      element: popup,
      className: 'ol-overlay-container ol-selectable z-20',
      positioning: 'bottom-center',
      offset: [0, -12],
    })
    map.addOverlay(newOverlay)
    overlay.current = newOverlay

    const redraw = () => {
      for (const layer of [...allLayers, ...Object.values(thematic)]) layer.changed()
    }
    // What is under the pointer: an area (the open state, behind the pies, included) or a cluster of offices.
    type NoPixel = { area: Area } | { group: Feature[] }
    const atPixel = (event: MapBrowserEvent): NoPixel | undefined => {
      const found = map.forEachFeatureAtPixel(
        event.pixel,
        (feature): NoPixel => {
          const inside = members(feature)
          if (!inside) return { area: area(feature) }
          return inside.length === 1 ? { area: area(inside[0]) } : { group: inside }
        },
        {
          // The pies (copies of the zones) too: clicking one is clicking the zone. The heat map has nothing to click.
          // In the country and a region, offices are only shown: the click goes to the area (popup and drill down).
          layerFilter: (layer) => {
            const clickable = state.current.level.kind === 'state' ? [offices, clustered] : []
            return [regions, states, ...clickable, ...Object.values(thematic)].some((candidateLayer) => candidateLayer === layer)
          },
        },
      )
      // The open state too: its popup drills up.
      return found
    }
    const areaAtPixel = (event: MapBrowserEvent) => {
      const found = atPixel(event)
      return found && 'area' in found ? found.area : undefined
    }

    // The pie under the pointer, for its tooltip: the zone, the layer and the slices' values.
    const pieAtPixel = (event: MapBrowserEvent): PieTip | undefined => {
      if (state.current.level.kind !== 'state') return undefined
      const ids = Object.keys(thematic) as (typeof THEMATIC_LAYERS)[number][]
      return map.forEachFeatureAtPixel(
        event.pixel,
        (feature, layer) => {
          const id = ids.find((candidate) => thematic[candidate] === layer)
          const target = area(feature)
          const pie = id && target.kind === 'office' ? pieOf(id, target.id) : undefined
          if (!id || !pie) return undefined
          const layerTitle = state.current.legend.find((layer) => layer.id === id)?.title ?? ''
          const [x, y] = event.pixel
          return { x, y, zone: target.name, layer: layerTitle, slices: pie.slices }
        },
        { layerFilter: (layer) => Object.values(thematic).some((legendLayer) => legendLayer === layer) },
      )
    }

    const onMove = (event: MapBrowserEvent) => {
      if (event.dragging) return setPieTip(undefined)
      setPieTip(pieAtPixel(event))
      const found = areaAtPixel(event)
      const hover = found ? keyOf(found) : undefined
      const target = map.getTargetElement()
      if (target) target.style.cursor = hover || atPixel(event) ? 'pointer' : ''
      if (hover !== state.current.hover) {
        state.current.hover = hover
        redraw()
      }
    }
    const onClick = (event: MapBrowserEvent) => {
      // A cluster of offices zooms the map to them: the zoom that shows all of them, but always at least one
      // level more (with the offices close together, fitting alone would only recenter).
      const found = atPixel(event)
      if (found && 'group' in found) {
        const extent = createEmpty()
        for (const member of found.group) extend(extent, member.getGeometry()!.getExtent())
        const view = map.getView()
        const [width, height] = map.getSize() ?? [0, 0]
        const resolution = view.getResolutionForExtent(extent, [Math.max(width - TABS_SPACE - 64, 1), Math.max(height - 128, 1)])
        const current = view.getZoom() ?? 0
        let zoom = Math.min(Math.max(view.getZoomForResolution(resolution) ?? current, current + 1), CLUSTER_MAX_ZOOM)
        // While the offices would still form a cluster at that zoom (two less than the cluster distance), one more.
        const points = found.group.map((member) => getCenter(member.getGeometry()!.getExtent()))
        const clustered = (z: number) => {
          const limit = CLUSTER_DISTANCE * view.getResolutionForZoom(z)
          return points.some(([x, y], i) => points.slice(i + 1).some(([u, v]) => Math.hypot(x - u, y - v) < limit))
        }
        while (zoom < CLUSTER_MAX_ZOOM && clustered(zoom)) zoom = Math.min(Math.floor(zoom) + 1, CLUSTER_MAX_ZOOM)
        view.animate({ center: getCenter(extent), zoom: Math.max(zoom, current), duration: 400 })
        return
      }
      const foundArea = found?.area
      // An office opens the Análise tab with it; other areas, the popup.
      if (foundArea?.kind === 'office') useApp.getState().analyzeOffice(foundArea)
      else useApp.getState().selectArea(foundArea && { area: foundArea, coordinate: event.coordinate })
    }
    map.on('pointermove', onMove)
    map.on('click', onClick)

    // Theme change: read the colours again and redraw.
    const observer = new MutationObserver(() => {
      state.current.colors = themeColors()
      redraw()
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    setLayers({ regions, states, offices, clustered, heat, thematic })

    return () => {
      observer.disconnect()
      map.un('pointermove', onMove)
      map.un('click', onClick)
      map.removeOverlay(newOverlay)
      map.removeControl(controller)
      for (const layer of [...Object.values(thematic), ...allLayers]) map.removeLayer(layer)
      setLayers(undefined)
    }
  }, [map, popup, controls, officesSource])

  // The thematic layers' numbers, from the level's report: the choropleth classes or, in a state, each zone's.
  useEffect(() => {
    const rows = report?.rows ?? []
    const nsdp = buildNsdp(rows.map(({ id, reenrollment }) => ({ key: id, groups: reenrollment })))
    const fromAbove = level.kind !== 'state'
    state.current.classes = new Map(fromAbove ? INDICATORS.map((indicator) => [indicator, classify(nsdp[indicator])]) : [])
    state.current.occurrences = fromAbove ? classifyOccurrences(rows) : undefined
    state.current.zones = fromAbove
      ? undefined
      : {
          byKey: Object.fromEntries(
            INDICATORS.map((indicator) => [indicator, new Map(nsdp[indicator].map((item) => [item.key, item]))]),
          ) as Record<keyof Nsdp, Map<string, ItemNsdp>>,
          largest: Object.fromEntries(
            INDICATORS.map((indicator) => [indicator, Math.max(0, ...nsdp[indicator].map(({ reenroll }) => reenroll))]),
          ) as Record<keyof Nsdp, number>,
          rows: new Map(rows.map((row) => [row.id, row])),
          largestOccurrences: Math.max(0, ...rows.map(({ duplicates }) => duplicates.occurrences)),
        }
    if (layers) for (const layer of Object.values(layers.thematic)) layer.changed()
  }, [layers, level, report])

  // The thematic layers copy the current level: the regions, the states or, in a state, the electoral zones (pies).
  useEffect(() => {
    if (!layers) return
    const source = { country: layers.regions.getSource(), region: layers.states.getSource(), state: officesSource }[level.kind]
    for (const layer of Object.values(layers.thematic)) layer.setSource(source)
  }, [layers, level, officesSource])

  // The legend: toggle, opacity and order. Offices stay on top; they and Face ou Digital only show in a state.
  const lowerLevel = level.kind === 'state'
  useEffect(() => {
    state.current.legend = legend
    if (!layers) return
    legend.forEach(({ id, visible, opacity, display }, index) => {
      if (id === 'offices') {
        // One display at a time: the pins, the clusters or the heat.
        const mode = display ?? 'points'
        const byMode = { points: layers.offices, cluster: layers.clustered, heat: layers.heat }
        for (const [modeKey, layer] of Object.entries(byMode)) {
          layer.setVisible(visible && modeKey === mode)
          layer.setOpacity(opacity / 100)
        }
        return
      }
      const layer = layers.thematic[id]
      layer.setVisible(visible && layerAtLevel(id, lowerLevel))
      layer.setOpacity(opacity / 100)
      // In a state, the pies sit above the state's shape; at the other levels, the colour sits below the outlines.
      layer.setZIndex((lowerLevel ? Z.pies : Z.outlines) - 1 - index)
    })
  }, [layers, legend, lowerLevel])

  // The office in the Análise tab is highlighted on the map.
  useEffect(() => {
    state.current.office = office && keyOf(office)
    layers?.offices.changed()
    layers?.clustered.changed()
  }, [layers, office])

  // On each level: redraw and fit the area (without animation the first time).
  const firstTime = useRef(true)
  useEffect(() => {
    state.current.level = level
    state.current.hover = undefined
    if (!map || !layers) return
    redraw(layers)
    fitLevel(map, layers, level, firstTime.current ? 0 : 400)
    firstTime.current = false
  }, [map, layers, level])

  // The legend's fit button: the level's offices (with the filters); the other layers cover the level. Each request is
  // handled only once.
  const handled = useRef(0)
  useEffect(() => {
    if (!framing || framing.done === handled.current || !map || !layers) return
    handled.current = framing.done
    const extent = framing.id === 'offices' || level.kind === 'state' ? officesSource.getExtent() : undefined
    if (extent && !isEmpty(extent)) map.getView().fit(extent, { padding: [48, TABS_SPACE, 48, 48], duration: 400, maxZoom: 12 })
    else fitLevel(map, layers, level, 400)
  }, [framing, map, layers, level, officesSource])

  // The popup points at the click or, when coming from the bar's selector, inside the area.
  useEffect(() => {
    state.current.selected = selected && keyOf(selected.area)
    if (!layers) return
    redraw(layers)
    const coordinate =
      selected && (selected.coordinate ?? labelPoint(search(layers, selected.area.kind, selected.area.id)?.getGeometry())?.getCoordinates())
    overlay.current?.setPosition(coordinate)
    if (!coordinate || !map) return
    // OpenLayers' auto pan does not know about the panel tabs over the map: we adjust it ourselves, after drawing.
    const frame = requestAnimationFrame(() => bringInside(map, popup))
    return () => cancelAnimationFrame(frame)
  }, [map, layers, popup, selected])

  const openArea = selected?.area
  // The popup's numbers, from the level's report: the open area (the state, at state level) or one below it.
  const areaTotals = (area: Area) => {
    const row = report && (report.id === area.id ? report.total : report.rows.find((row) => row.id === area.id))
    return totalsFromGroups(row?.reenrollment ?? { faceOnly: 0, fingerprintOnly: 0, both: 0, none: 0 })
  }
  return (
    <section data-component="MapView" data-level={level.kind} aria-label="Mapa" className="relative min-w-0 flex-1">
      <div data-part="ol-target" ref={targetRef} className="absolute inset-0" onPointerLeave={() => setPieTip(undefined)} />
      {pieTip && (
        // The values of the pie under the pointer. A mouse aid: the same numbers are in the legend and the Análise, so
        // it stays out of the accessibility tree.
        <div
          data-part="pie-tooltip"
          aria-hidden="true"
          className="pointer-events-none absolute z-20 min-w-44 -translate-x-1/2 -translate-y-[calc(100%+16px)] rounded-xl border-2 border-border bg-card px-3 py-2 text-sm shadow-lg"
          style={{ left: pieTip.x, top: pieTip.y }}
        >
          <p className="m-0 font-bold">{pieTip.zone}</p>
          <p className="m-0 mb-1 text-xs text-muted-foreground">{pieTip.layer}</p>
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {pieTip.slices.map(({ label, color, value }) => {
              const total = pieTip.slices.reduce((sum, slice) => sum + slice.value, 0)
              return (
                <li key={label} className="flex items-center gap-2">
                  <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: color }} />
                  <span className="flex-1">{label}</span>
                  <span className="font-bold tabular-nums">{formatNumber(value)}</span>
                  <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                    {total ? Math.round((100 * value) / total) : 0}%
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {(loadingOffices || loadingReport) && (
        // The level's requests (offices and report) in progress, at the top of the map.
        <div
          data-part="loading"
          className="pointer-events-none absolute top-3 left-1/2 z-10 -translate-x-1/2 rounded-full border-2 border-border bg-card px-3 py-1.5 text-sm font-semibold shadow-lg"
        >
          <Spinner size="small" label="Carregando os dados do mapa…" />
        </div>
      )}
      {createPortal(<MapControls map={map} onFit={() => map && layers && fitLevel(map, layers, level, 400)} />, controls)}
      {openArea &&
        createPortal(
          <AreaPopup
            // A new area remounts the popup, which takes focus again.
            key={keyOf(openArea)}
            area={openArea}
            totals={areaTotals(openArea)}
            // The open state: only the drill up (we are already inside it).
            onDrillDown={
              canEnter(openArea) && !(level.kind === 'state' && openArea.id === level.state.id)
                ? () => navigate(enter(openArea))
                : undefined
            }
            onDrillUp={level.kind === 'country' ? undefined : () => navigate(goUp(level))}
            onClose={() => selectArea(undefined)}
          />,
          popup,
        )}
    </section>
  )
}
