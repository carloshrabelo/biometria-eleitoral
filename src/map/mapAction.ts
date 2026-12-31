import { storageKey } from '../store/storage'

/** Something another page asks the map to do when it opens: for now, open a case in the Análise. */
export type MapAction = { type: 'openCase'; caseId: string }

const KEY = storageKey('map', 'action')

/** Leaves an action for the map (in localStorage), to run the next time the map page opens. */
export function requestMapAction(action: MapAction) {
  try {
    localStorage.setItem(KEY, JSON.stringify(action))
  } catch {
    // Storage blocked: the map opens as it was.
  }
}

/** The action waiting for the map, if any. */
export function pendingMapAction(): MapAction | undefined {
  try {
    const saved = localStorage.getItem(KEY)
    return saved ? (JSON.parse(saved) as MapAction) : undefined
  } catch {
    return undefined
  }
}

/** The map ran the action (or could not): it is removed. */
export function clearMapAction() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Nothing to remove.
  }
}
