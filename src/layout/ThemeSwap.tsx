import { MoonIcon, SunIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { focusRing } from '../puniui/components/ui/button'
import { cn } from '../puniui/lib/utils'
import { useColorMode } from '../theme/useColorMode'

/** Each icon's place: the current theme's in view; the other turned and shrunk away behind it. */
const shown = 'rotate-0 scale-100 opacity-100'
const hidden = 'scale-50 opacity-0'

/**
 * The light/dark theme as a swap: one button whose sun turns into the moon (and back). A toggle button: the name stays
 * "Tema escuro" and aria-pressed says whether it is on.
 */
export function ThemeSwap() {
  const { t } = useTranslation()
  const [mode, setMode] = useColorMode()
  const dark = mode === 'dark'
  return (
    <button
      data-component="ThemeSwap"
      data-mode={mode}
      type="button"
      aria-label={t('theme.dark')}
      aria-pressed={dark}
      onClick={() => setMode(dark ? 'light' : 'dark')}
      className={cn(
        'grid size-10 flex-none cursor-pointer place-items-center rounded-full border-0 bg-transparent text-primary-foreground hover:bg-black/10',
        focusRing,
      )}
    >
      {/* Both icons in the same cell, one over the other. */}
      <SunIcon
        size={22}
        weight="fill"
        aria-hidden="true"
        className={cn(
          'col-start-1 row-start-1 transition duration-300 motion-reduce:transition-none',
          dark ? `-rotate-90 ${hidden}` : shown,
        )}
      />
      <MoonIcon
        size={22}
        weight="fill"
        aria-hidden="true"
        className={cn(
          'col-start-1 row-start-1 transition duration-300 motion-reduce:transition-none',
          dark ? shown : `rotate-90 ${hidden}`,
        )}
      />
    </button>
  )
}
