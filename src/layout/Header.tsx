import { ChartPieSliceIcon, FingerprintIcon, ListChecksIcon, MapTrifoldIcon, MoonIcon, RankingIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { AppBar, AppBarTitle } from '../puniui/components/ui/app-bar'
import { Switch } from '../puniui/components/ui/switch'
import { useColorMode } from '../theme/useColorMode'
import { LanguageSwitch } from './LanguageSwitch'

/** The app's pages, in the header: the summary, the map, the triage of the cases, the rankings and the collection quality. */
const PAGES = [
  { to: '/resumo', key: 'summary', Icon: ChartPieSliceIcon },
  { to: '/mapa', key: 'map', Icon: MapTrifoldIcon },
  { to: '/casos', key: 'cases', Icon: ListChecksIcon },
  { to: '/ranking', key: 'ranking', Icon: RankingIcon },
  { to: '/digitais', key: 'quality', Icon: FingerprintIcon },
] as const

/** The header: the system's name, the pages, the language and the light/dark theme switch. */
export function Header() {
  const { t } = useTranslation()
  const [mode, setMode] = useColorMode()

  return (
    <AppBar data-component="Header" className="border-primary-shadow bg-primary text-primary-foreground">
      {/* On a phone the title is short, so the pages and the theme switch fit; screen readers get the whole name. */}
      <AppBarTitle
        title={
          <>
            <span aria-hidden="true" className="sm:hidden">
              {t('app.shortTitle')}
            </span>
            <span className="max-sm:sr-only">{t('app.title')}</span>
          </>
        }
        className="flex-none"
      />
      {/* The app's pages; the current one is marked (aria-current). */}
      <nav aria-label={t('nav.label')} className="ml-2 flex flex-1 gap-1 sm:ml-4">
        {PAGES.map(({ to, key, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 font-bold md:px-3 text-primary-foreground no-underline hover:bg-black/10 aria-[current=page]:bg-black/15"
          >
            <Icon size={20} weight="bold" aria-hidden="true" />
            {/* On a phone only the icons show; the name stays for screen readers. */}
            <span className="max-md:sr-only">{t(`nav.${key}`)}</span>
          </NavLink>
        ))}
      </nav>
      <LanguageSwitch />
      <Switch
        checked={mode === 'dark'}
        onChange={(dark) => setMode(dark ? 'dark' : 'light')}
        label={<MoonIcon aria-label={t('theme.dark')} weight="fill" />}
      />
    </AppBar>
  )
}
