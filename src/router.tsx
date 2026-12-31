import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from './layout/AppLayout'
import { CasePage } from './cases/CasePage'
import { CasesPage } from './cases/CasesPage'
import { MapPage } from './pages/MapPage'
import { QualityPage } from './quality/QualityPage'
import { RankingPage } from './ranking/RankingPage'
import { SummaryPage } from './summary/SummaryPage'
import { NotFoundPage } from './pages/NotFoundPage'

/** The app's pages. The map's drill-down level is not in the URL: it lives in the store (localStorage). */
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
        { path: 'digitais', element: <QualityPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
)
