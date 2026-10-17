import type { Activity } from "@/features/audit/dto/schema"

import { calendarDaysBetween, formatTime } from "./format"

const LOCALE = "fr-FR"

export type ActivityDay = { key: string; label: string; items: Activity[] }

// « Aujourd'hui », « Hier », sinon « Lundi 5 octobre » (« Lundi 5 octobre 2025 » hors année).
function dayLabelFactory(date: Date, now: Date) {
  const days = calendarDaysBetween(now, date)
  if (days === 0) return "Aujourd'hui"
  if (days === 1) return "Hier"
  const label = date.toLocaleDateString(LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

// Regroupe par jour calendaire, en gardant l'ordre reçu (le plus récent d'abord).
export function groupActivitiesByDay(
  activities: Activity[],
  now: Date = new Date()
): ActivityDay[] {
  const days: ActivityDay[] = []
  for (const activity of activities) {
    const key = `${activity.occurredAt.getFullYear()}-${activity.occurredAt.getMonth()}-${activity.occurredAt.getDate()}`
    const last = days.at(-1)
    if (last?.key === key) {
      last.items.push(activity)
    } else {
      days.push({
        key,
        label: dayLabelFactory(activity.occurredAt, now),
        items: [activity],
      })
    }
  }
  return days
}

// « 1 250 000 $ », « 12 500 $ / mois »
export function formatActivityAmount(amount: NonNullable<Activity["amount"]>) {
  const value = new Intl.NumberFormat(LOCALE).format(amount.value)
  return amount.perMonth ? `${value} $ / mois` : `${value} $`
}

// « +2 vs période précédente », « = période précédente », « −3 vs période précédente »
export function formatKpiDelta(delta: number) {
  if (delta === 0) return "= période précédente"
  const sign = delta > 0 ? "+" : "−"
  return `${sign}${Math.abs(delta)} vs période précédente`
}

export { formatTime as formatActivityTime }
