import enFingers from './locales/en/fingers'
import enExceptions from './locales/en/exceptions'
import enTrends from './locales/en/trends'
import enRegistration from './locales/en/registration'
import ptFingers from './locales/pt/fingers'
import ptExceptions from './locales/pt/exceptions'
import ptTrends from './locales/pt/trends'
import ptRegistration from './locales/pt/registration'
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
 * layers; analysis: the Análise panel; cases: the cases pages; reports: the Resumo and Ranking pages and the Qualidade's layout, overview, comparison and
 * collections; fingers: the Dedos page; exceptions, trends (Evolução, Comparativo) and registration: the other Qualidade
 * pages.
 */
export const resources = {
  pt: {
    common: ptCommon,
    map: ptMap,
    analysis: ptAnalysis,
    cases: ptCases,
    reports: ptReports,
    fingers: ptFingers,
    exceptions: ptExceptions,
    trends: ptTrends,
    registration: ptRegistration,
  },
  en: {
    common: enCommon,
    map: enMap,
    analysis: enAnalysis,
    cases: enCases,
    reports: enReports,
    fingers: enFingers,
    exceptions: enExceptions,
    trends: enTrends,
    registration: enRegistration,
  },
}
