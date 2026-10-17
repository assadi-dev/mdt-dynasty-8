import { formatRelativeTime } from "@/lib/date-format"

const LOCALE = "fr-FR"

function startOfDay(date: Date) {
  const day = new Date(date)
  day.setHours(0, 0, 0, 0)
  return day
}

// Écart en jours calendaires entre deux dates (0 = même jour, 1 = la veille).
export function calendarDaysBetween(later: Date, earlier: Date) {
  return Math.round(
    (startOfDay(later).getTime() - startOfDay(earlier).getTime()) /
      (24 * 60 * 60 * 1000)
  )
}

export function formatTime(date: Date) {
  return date.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" })
}

// « 14 mars 2025 »
export function formatMemberSince(date: Date) {
  return date.toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

// « 28 sept. 2026 »
export function formatShortDate(date: Date) {
  return date.toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

// « Aujourd'hui, 09:42 », « Hier, 17:48 », sinon « 5 oct. 2026, 18:20 ».
export function formatLastSignIn(date: Date, now: Date = new Date()) {
  const days = calendarDaysBetween(now, date)
  if (days === 0) return `Aujourd'hui, ${formatTime(date)}`
  if (days === 1) return `Hier, ${formatTime(date)}`
  return `${formatShortDate(date)}, ${formatTime(date)}`
}

// « Modifié pour la dernière fois il y a 3 mois. » ; null : jamais changé depuis la création.
export function formatPasswordAge(changedAt: Date | null) {
  if (!changedAt) return "Jamais modifié depuis la création du compte."
  const relative = formatRelativeTime(changedAt)
  const when = relative === "à l'instant" ? relative : `il y a ${relative}`
  return `Modifié pour la dernière fois ${when}.`
}

// IBAN affiché collé et en majuscules (« FR7630006000011234567890189 ») : les espaces saisis
// sont ignorés, l'IBAN est stocké tel que l'administrateur l'a saisi.
export function normalizeIban(iban: string) {
  return iban.replace(/\s+/g, "").toUpperCase()
}
