import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from './layout/AppLayout'
import { CasePage } from './cases/CasePage'
import { CasesPage } from './cases/CasesPage'
import { MapPage } from './pages/MapPage'
import { FingersPage } from './fingers/FingersPage'
import { CollectionsPage } from './quality/CollectionsPage'
import { ComparisonPage } from './quality/ComparisonPage'
import { ExceptionsPage } from './quality/exceptions/ExceptionsPage'
import { OverviewPage } from './quality/OverviewPage'
import { QualityLayout } from './quality/QualityLayout'
import { RegistrationPage } from './quality/registration/RegistrationPage'
import { RegistrationSearchPage } from './quality/registration/RegistrationSearchPage'
import { EvolutionPage } from './quality/trends/EvolutionPage'
import { RankingPage } from './ranking/RankingPage'
import { SummaryPage } from './summary/SummaryPage'
import { NotFoundPage } from './pages/NotFoundPage'

/**
 * The app's pages, in two modules: Batimento biométrico (the summary, the map, the cases, the rankings and the fingers)
 * and Qualidade da biometria (its sections under /qualidade). The map's drill-down level is not in the URL: it lives in
 * the store (localStorage).
 */
export const router = createBrowserRouter(
  [
    {
      element: <AppLayout />,
      children: [
        { index: true, element: <Navigate replace to="/mapa" /> },
        { path: 'resumo', element: <SummaryPage /> },
        { path: 'mapa', element: <MapPage /> },
        { path: 'casos', element: <CasesPage /> },
        { path: 'casos/:caseId', element: <CasePage /> },
        { path: 'ranking', element: <RankingPage /> },
        { path: 'dedos', element: <FingersPage /> },
        {
          path: 'qualidade',
          element: <QualityLayout />,
          children: [
            { index: true, element: <OverviewPage /> },
            { path: 'comparativo', element: <ComparisonPage /> },
            { path: 'excecoes', element: <ExceptionsPage /> },
            { path: 'evolucao', element: <EvolutionPage /> },
            { path: 'coletas', element: <CollectionsPage /> },
            { path: 'inscricao', element: <RegistrationSearchPage /> },
            { path: 'inscricao/:registrationId', element: <RegistrationPage /> },
          ],
        },
        // The quality page's old address.
        { path: 'digitais', element: <Navigate replace to="/qualidade" /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
)
