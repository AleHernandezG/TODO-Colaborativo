import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function useDateLabels() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language.startsWith('en') ? 'en-US' : 'es-ES'

  return useMemo(() => {
    const month = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' })
    const short = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })
    const long = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })

    const formatWith = (formatter: Intl.DateTimeFormat) => (isoDate: string) => {
      const date = new Date(isoDate)
      return Number.isNaN(date.getTime()) ? t('expenses.unknownDate') : formatter.format(date)
    }

    return {
      monthOf: (isoDate: string) => capitalize(formatWith(month)(isoDate)),
      shortDate: formatWith(short),
      longDate: formatWith(long),
    }
  }, [locale, t])
}
