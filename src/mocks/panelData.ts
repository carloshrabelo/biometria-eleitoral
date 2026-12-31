import type { PanelData } from '../domain/types'

/*
 * Mock data for the panels. Everything is fictitious: sample names, voter IDs with zeros and round numbers inspired by
 * the screens. Never put real data here (see "Cuidados" in the README).
 */

/** The legend note of the re-enrollment layers. */
const REENROLLMENT_NOTE = 'Percentual de eleitores a recadastrar, em classes por quebras naturais (Jenks). No estado, a pizza de cada zona.'

export const panelData: PanelData = {
  level: { path: ['Brasil'] },

  baseMaps: [
    { id: 'streets', label: 'Ruas', description: 'Ruas, cidades e divisas.' },
    { id: 'humanitarian', label: 'Humanitário', description: 'Ruas com cores mais suaves.' },
    { id: 'relief', label: 'Relevo', description: 'Curvas de nível e relevo sombreado.' },
    { id: 'topographic', label: 'Topográfico', description: 'Relevo sombreado com ruas e nomes.' },
    { id: 'satellite', label: 'Satélite', description: 'Imagens de satélite.' },
    { id: 'light', label: 'Claro', description: 'Fundo neutro, para destacar as camadas.' },
    { id: 'dark', label: 'Escuro', description: 'Fundo escuro, para o tema escuro.' },
  ],

  layers: [
    {
      id: 'offices',
      title: 'Cartórios eleitorais',
      visible: true,
      opacity: 100,
      items: [{ label: 'Cartório', color: '#2D3776', registrations: 0 }],
      display: 'points',
    },
    {
      id: 'face-or-fingerprint',
      title: 'Face ou Digital',
      visible: true,
      opacity: 65,
      // The classes come from the current level (src/domain/reenrollment.ts).
      items: [],
      note: REENROLLMENT_NOTE,
    },
    {
      id: 'face-and-fingerprint',
      title: 'Face e Digital',
      visible: false,
      opacity: 65,
      // The classes come from the current level (src/domain/reenrollment.ts).
      items: [],
      note: REENROLLMENT_NOTE,
    },
    {
      id: 'face-only',
      title: 'Somente Face',
      visible: false,
      opacity: 65,
      // The classes come from the current level (src/domain/reenrollment.ts).
      items: [],
      note: REENROLLMENT_NOTE,
    },
    {
      id: 'fingerprint-only',
      title: 'Somente Digital',
      visible: false,
      opacity: 65,
      // The classes come from the current level (src/domain/reenrollment.ts).
      items: [],
      note: REENROLLMENT_NOTE,
    },
    {
      id: 'duplicates',
      title: 'Duplicidades',
      visible: false,
      opacity: 65,
      // The classes come from the level's report (src/domain/duplicates.ts).
      items: [],
      note: 'O tamanho do gráfico em cada área indica a quantidade agregada.',
    },
  ],

  filters: {
    // They start restricting nothing: every office shows.
    faceScore: { min: 0, max: 100, limits: { min: 0, max: 100 } },
    fingerprintScore: { min: 0, max: 100, limits: { min: 0, max: 100 } },
    fingerprintCount: { value: 0, limits: { min: 0, max: 4 } },
  },
}
