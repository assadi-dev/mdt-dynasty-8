import { calendarDaysBetween } from "@/lib/date-format"

// La mise en forme du journal d'audit, partagée par « Mes activités » et la page admin : un fil regroupé par jour, un montant. Pure, sans
// dépendance à une feature.

const LOCALE = "fr-FR"

export type DayGroup<T> = { key: string; label: string; items: T[] }

// « Aujourd'hui », « Hier », sinon « Lundi 5 octobre » (« Lundi 5 octobre 2025 » hors année).
export function dayLabel(date: Date, now: Date = new Date()) {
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

// Regroupe par jour calendaire en gardant l'ordre reçu (le plus récent d'abord) : deux jours identiques mais non consécutifs restent deux
// groupes, la liste n'est jamais réordonnée.
export function groupByDay<T>(
  items: T[],
  getDate: (item: T) => Date,
  now: Date = new Date()
): DayGroup<T>[] {
  const days: DayGroup<T>[] = []
  for (const item of items) {
    const date = getDate(item)
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
    const last = days.at(-1)
    if (last?.key === key) last.items.push(item)
    else days.push({ key, label: dayLabel(date, now), items: [item] })
  }
  return days
}

// « 1 250 000 $ », « 60 $ / jour » : une location se paie **par jour**.
export function formatAmount(value: number, perDay = false) {
  const formatted = new Intl.NumberFormat(LOCALE).format(value)
  return perDay ? `${formatted} $ / jour` : `${formatted} $`
}
