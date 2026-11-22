// Les périodes de « Mes activités » : les N derniers jours, **aujourd'hui compris** (« 7 derniers jours » = aujourd'hui et les six
// précédents), à l'heure du serveur, comme les jours du journal (`from` / `to`). La période précédente a la même durée et la touche : c'est
// celle de l'écart des indicateurs.
export const ACTIVITY_PERIOD_DAYS = { "7d": 7, "30d": 30, "90d": 90 } as const

export type ActivityPeriodKey = keyof typeof ACTIVITY_PERIOD_DAYS

// `to` est exclu.
export type ActivityWindow = { from: Date; to: Date }

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

export function activityWindows(
  period: ActivityPeriodKey,
  now: Date = new Date()
): { current: ActivityWindow; previous: ActivityWindow } {
  const days = ACTIVITY_PERIOD_DAYS[period]
  const today = addDays(now, 0)
  const from = addDays(today, -(days - 1))
  return {
    // `to` : demain à minuit, le jour courant en entier.
    current: { from, to: addDays(today, 1) },
    previous: { from: addDays(from, -days), to: from },
  }
}
