import { fromLonLat } from 'ol/proj'
import type { BaseMapId } from '../domain/types'

/** Initial view: the whole country (the "Brasil" level of the drill down). */
export const INITIAL_VIEW = { center: fromLonLat([-54, -14]), zoom: 4, minZoom: 3, maxZoom: 18 }

const OSM = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
const ESRI = (service: string) => `https://server.arcgisonline.com/ArcGIS/rest/services/${service}/MapServer/tile/{z}/{y}/{x}`

/**
 * Base maps (the "Mapa de fundo" panel). They are public servers that need no key and are fine for development:
 * replace them with a contracted provider before production. `maxZoom` is the server's last level; above it OpenLayers
 * enlarges the tiles.
 */
export const BASE_LAYERS: Record<BaseMapId, { url: string; attributions: string; maxZoom?: number }> = {
  streets: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attributions: OSM },
  humanitarian: {
    url: 'https://{a-c}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
    attributions: `${OSM}, estilo do <a href="https://www.hotosm.org">Humanitarian OpenStreetMap Team</a>`,
  },
  relief: {
    url: 'https://{a-c}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attributions: '© <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA), dados © OpenStreetMap',
    maxZoom: 17,
  },
  topographic: { url: ESRI('World_Topo_Map'), attributions: 'Tiles © Esri e colaboradores' },
  satellite: { url: ESRI('World_Imagery'), attributions: 'Tiles © Esri — Maxar, Earthstar Geographics e a comunidade GIS' },
  light: { url: ESRI('Canvas/World_Light_Gray_Base'), attributions: 'Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap', maxZoom: 16 },
  dark: { url: ESRI('Canvas/World_Dark_Gray_Base'), attributions: 'Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap', maxZoom: 16 },
}

/** The base map thumbnail: the server tile that covers the centre of Brazil (zoom 4). */
export const baseMapThumbnail = (id: BaseMapId) =>
  BASE_LAYERS[id].url.replace('{a-c}', 'a').replace('{z}', '4').replace('{x}', '5').replace('{y}', '8')
