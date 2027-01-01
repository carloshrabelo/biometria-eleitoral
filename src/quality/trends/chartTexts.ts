import { useTranslation } from 'react-i18next'
import type { CartesianChartProps } from '../../puniui/components/ui/chart/line-chart'

/** The texts every chart of the trends pages needs, in the current language: loading, keyboard, the table view. */
export function useChartTexts() {
  const { t } = useTranslation(['trends', 'reports'])
  return {
    keyboardLabel: t('chart.keyboard'),
    loadingText: t('chart.loading'),
    updatingText: t('chart.updating'),
    emptyText: t('chart.empty'),
    showTableText: t('reports:chart.showTable'),
    hideTableText: t('reports:chart.hideTable'),
  } satisfies Partial<CartesianChartProps>
}
