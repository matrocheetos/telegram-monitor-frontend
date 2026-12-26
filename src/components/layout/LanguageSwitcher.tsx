import { useI18n, type SupportedLocale } from '../../lib/i18n'

interface LanguageSwitcherProps {
  variant?: 'dark' | 'light'
}

export function LanguageSwitcher({ variant = 'light' }: LanguageSwitcherProps) {
  const { locale, setLocale, t } = useI18n()

  const isDark = variant === 'dark'

  const activeColor = isDark ? 'text-sky-400' : 'text-blue-600'
  const inactiveColor = isDark
    ? 'text-slate-400 hover:text-slate-200'
    : 'text-slate-600 hover:text-slate-900'
  const separatorColor = 'text-slate-500'

  const handleSelect = (lang: SupportedLocale) => {
    if (locale !== lang) {
      setLocale(lang)
    }
  }

  return (
    <div
      className="inline-flex items-center gap-0.5 text-[13px] select-none"
      role="group"
      aria-label={t.aria.languageSelection}
    >
      <button
        type="button"
        onClick={() => handleSelect('pt-BR')}
        className={`cursor-pointer px-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-xs touch-manipulation ${
          locale === 'pt-BR' ? `${activeColor} font-bold` : `${inactiveColor} font-normal`
        }`}
        aria-pressed={locale === 'pt-BR'}
      >
        PT
      </button>
      <span className={`${separatorColor} font-normal`} aria-hidden="true">
        |
      </span>
      <button
        type="button"
        onClick={() => handleSelect('en-US')}
        className={`cursor-pointer px-1.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-xs touch-manipulation ${
          locale === 'en-US' ? `${activeColor} font-bold` : `${inactiveColor} font-normal`
        }`}
        aria-pressed={locale === 'en-US'}
      >
        EN
      </button>
    </div>
  )
}
