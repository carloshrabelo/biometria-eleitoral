import {
  ChartPieSliceIcon,
  FingerprintIcon,
  HandPalmIcon,
  ListChecksIcon,
  MapTrifoldIcon,
  MoonIcon,
  RankingIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { AppBar, AppBarTitle } from '../puniui/components/ui/app-bar'
import { Switch } from '../puniui/components/ui/switch'
import { cn } from '../puniui/lib/utils'
import { useColorMode } from '../theme/useColorMode'
import { LanguageSwitch } from './LanguageSwitch'

/**
 * The app's pages in the header, in its two modules (as the original system's portals): Batimento biométrico (the
 * summary, the map, the triage of the cases, the rankings and the fingers) and Qualidade da biometria (its sections).
 */
const GROUPS = [
  {
    key: 'matching',
    pages: [
      { to: '/resumo', key: 'summary', Icon: ChartPieSliceIcon },
      { to: '/mapa', key: 'map', Icon: MapTrifoldIcon },
      { to: '/casos', key: 'cases', Icon: ListChecksIcon },
      { to: '/ranking', key: 'ranking', Icon: RankingIcon },
      { to: '/dedos', key: 'fingers', Icon: HandPalmIcon },
    ],
  },
  { key: 'quality', pages: [{ to: '/qualidade', key: 'quality', Icon: FingerprintIcon }] },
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
      {/* The app's pages, by module, the modules apart; the current page is marked (aria-current). */}
      <nav aria-label={t('nav.label')} className="ml-2 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto sm:ml-4">
        {GROUPS.map(({ key: group, pages }, index) => (
          <ul
            key={group}
            aria-label={t(`nav.groups.${group}`)}
            className={cn('m-0 flex flex-none list-none items-center gap-1 p-0', index > 0 && 'ml-1 border-l-2 border-white/25 pl-2')}
          >
            {pages.map(({ to, key, Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 font-bold text-primary-foreground no-underline hover:bg-black/10 aria-[current=page]:bg-black/15 lg:px-3"
                >
                  <Icon size={20} weight="bold" aria-hidden="true" />
                  {/* On smaller screens only the icons show; the name stays for screen readers. */}
                  <span className="max-lg:sr-only">{t(`nav.${key}`)}</span>
                </NavLink>
              </li>
            ))}
          </ul>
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
