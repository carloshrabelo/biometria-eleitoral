import type { PanelData } from '../domain/types'
import { ALL_KINDS } from '../domain/duplicates'

/*
 * Mock data for the panels. Everything is fictitious: sample names, voter IDs with zeros and round numbers inspired by
 * the screens. Never put real data here (see "Cuidados" in the README).
 */

export const panelData: PanelData = {
  level: { path: ['Brasil'] },

  // Their names and descriptions come from the texts (map:baseMaps), in the current language.
  baseMaps: [
    { id: 'streets' },
    { id: 'humanitarian' },
    { id: 'relief' },
    { id: 'topographic' },
    { id: 'satellite' },
    { id: 'light' },
    { id: 'dark' },
  ],

  // The titles and notes come from the texts, in the current language (src/domain/displays.ts).
  layers: [
    {
      id: 'top-pluralities',
      visible: false,
      opacity: 100,
      display: 'points',
      // First, above everything (its marks take the click). The item comes from the texts (src/domain/duplicates.ts).
      items: [],
    },
    {
      id: 'occurrences',
      visible: true,
      opacity: 65,
      // The items come from the level's report, by display (src/domain/duplicates.ts).
      items: [],
      display: 'points',
      kinds: ALL_KINDS,
    },
    {
      id: 'offices',
      visible: false,
      opacity: 100,
      // The item comes from the texts (src/domain/displays.ts).
      items: [],
    },
    {
      id: 'face-and-fingerprint',
      visible: true,
      opacity: 65,
      // The classes come from the current level (src/domain/reenrollment.ts).
      items: [],
    },
    {
      id: 'face-only',
      visible: false,
      opacity: 65,
      // The classes come from the current level (src/domain/reenrollment.ts).
      items: [],
    },
    {
      id: 'fingerprint-only',
      visible: false,
      opacity: 65,
      // The classes come from the current level (src/domain/reenrollment.ts).
      items: [],
    },
  ],

  filters: {
    // They start restricting nothing: every office shows.
    faceScore: { min: 0, max: 100, limits: { min: 0, max: 100 } },
    fingerprintScore: { min: 0, max: 100, limits: { min: 0, max: 100 } },
    fingerprintCount: { value: 0, limits: { min: 0, max: 4 } },
  },
}
