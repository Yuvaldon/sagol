import { NOTIFICATIONS } from '@config'
import { t } from '@i18n'

/** What the dynamic pace means, with the hour of the summary (D-571): said where it is chosen, and once as notifications go on. */
export function dynamicWords(): string {
  return [t('notifications.dynamicSoon'), String(NOTIFICATIONS.summaryHour), ':00'].join('')
}
