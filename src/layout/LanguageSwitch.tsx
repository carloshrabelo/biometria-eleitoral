import { useTranslation } from 'react-i18next'
import { chooseLanguage, currentLanguage, LANGUAGES } from '../i18n'
import { Button } from '../puniui/components/ui/button'
import { ButtonGroup } from '../puniui/components/ui/button-group'

/** The language switch in the header: PT and EN, the current one pressed. The choice is kept in localStorage. */
export function LanguageSwitch() {
  const { t } = useTranslation()
  const language = currentLanguage()
  return (
    // The PuniUI component passes no data-* to the DOM: a wrapper that adds no box carries the component's name.
    <div data-component="LanguageSwitch" className="contents">
      <ButtonGroup label={t('language.label')} variant="ghost" size="small" className="flex-none">
        {LANGUAGES.map(({ code, short, name }) => (
          <Button
            key={code}
            lang={code === 'pt' ? 'pt-BR' : 'en'}
            aria-pressed={code === language}
            onClick={() => void chooseLanguage(code)}
            className={code === language ? 'bg-black/15 text-primary-foreground' : 'text-primary-foreground hover:bg-black/10'}
          >
            {/* The name keeps the visible text ("PT – Português"), as screen reader and voice users expect. */}
            {short}
            <span className="sr-only"> – {name}</span>
          </Button>
        ))}
      </ButtonGroup>
    </div>
  )
}
