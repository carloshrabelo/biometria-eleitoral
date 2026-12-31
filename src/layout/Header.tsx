import { ChartPieSliceIcon, FingerprintIcon, ListChecksIcon, MapTrifoldIcon, MoonIcon, RankingIcon } from '@phosphor-icons/react'
import { NavLink } from 'react-router'
import { AppBar, AppBarTitle } from '../puniui/components/ui/app-bar'
import { Switch } from '../puniui/components/ui/switch'
import { useColorMode } from '../theme/useColorMode'

/** The app's pages, in the header: the summary, the map, the triage of the cases, the rankings and the collection quality. */
const PAGES = [
  { to: '/resumo', label: 'Resumo', Icon: ChartPieSliceIcon },
  { to: '/mapa', label: 'Mapa', Icon: MapTrifoldIcon },
  { to: '/casos', label: 'Casos', Icon: ListChecksIcon },
  { to: '/ranking', label: 'Ranking', Icon: RankingIcon },
  { to: '/digitais', label: 'Digitais', Icon: FingerprintIcon },
]

/** The header: the system's name, the pages and the light/dark theme switch. */
export function Header() {
  const [mode, setMode] = useColorMode()

  return (
    <AppBar data-component="Header" className="border-primary-shadow bg-primary text-primary-foreground">
      {/* On a phone the title is short, so the pages and the theme switch fit; screen readers get the whole name. */}
      <AppBarTitle
        title={
          <>
            Biometria<span className="max-sm:sr-only"> Eleitoral</span>
          </>
        }
        className="flex-none"
      />
      {/* The app's pages; the current one is marked (aria-current). */}
      <nav aria-label="Páginas" className="ml-2 flex flex-1 gap-1 sm:ml-4">
        {PAGES.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 font-bold md:px-3 text-primary-foreground no-underline hover:bg-black/10 aria-[current=page]:bg-black/15"
          >
            <Icon size={20} weight="bold" aria-hidden="true" />
            {/* On a phone only the icons show; the name stays for screen readers. */}
            <span className="max-md:sr-only">{label}</span>
          </NavLink>
        ))}
      </nav>
      <Switch
        checked={mode === 'dark'}
        onChange={(dark) => setMode(dark ? 'dark' : 'light')}
        label={<MoonIcon aria-label="Tema escuro" weight="fill" />}
      />
    </AppBar>
  )
}
