import enAnalysis from './locales/en/analysis'
import enCases from './locales/en/cases'
import enCommon from './locales/en/common'
import enMap from './locales/en/map'
import enReports from './locales/en/reports'
import ptAnalysis from './locales/pt/analysis'
import ptCases from './locales/pt/cases'
import ptCommon from './locales/pt/common'
import ptMap from './locales/pt/map'
import ptReports from './locales/pt/reports'

/**
 * The texts by language and namespace. common: the header, the layout, the shared labels; map: the map, its panels and
 * layers; analysis: the Análise panel; cases: the cases pages; reports: the Resumo, Ranking and Digitais pages.
 */
export const resources = {
  pt: { common: ptCommon, map: ptMap, analysis: ptAnalysis, cases: ptCases, reports: ptReports },
  en: { common: enCommon, map: enMap, analysis: enAnalysis, cases: enCases, reports: enReports },
}
