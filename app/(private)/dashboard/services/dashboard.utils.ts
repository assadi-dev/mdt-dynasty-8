const AMOUNT_FORMAT = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 0,
})
const RATE_FORMAT = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
})
const SHARE_FORMAT = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  maximumFractionDigits: 0,
})
const SHORT_DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
})
const TIME_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
})
const DAY_PARTS_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
})
const MONTH_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  month: "long",
  timeZone: "UTC",
})

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1)

// « 1 125 257$ », comme la maquette (le dollar après le montant).
export const formatDollars = (amount: number) =>
  `${AMOUNT_FORMAT.format(amount)}$`

// « +16 191$ », « -2 300$ ».
export const formatSignedDollars = (amount: number) =>
  `${amount > 0 ? "+" : ""}${formatDollars(amount)}`

// « +1,44 % », « -0,50 % », « 0,00 % ».
export const formatRate = (rate: number) => RATE_FORMAT.format(rate)

// « 81 % ».
export const formatShare = (share: number) => SHARE_FORMAT.format(share)

// « 14/09/2026 » pour une date ISO « 2026-09-14 ».
export const formatShortDate = (isoDate: string) =>
  SHORT_DATE_FORMAT.format(new Date(isoDate))

// « 11:14 ».
export const formatTime = (date: Date) => TIME_FORMAT.format(date)

// « Sam 19 sept 2026 » : jour et mois abrégés, sans point.
export const formatDayLabel = (date: Date) =>
  capitalize(
    DAY_PARTS_FORMAT.formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => part.value.replace(/\.$/, ""))
      .join(" ")
  )

// « Septembre ».
export const formatMonth = (month: number) =>
  capitalize(MONTH_FORMAT.format(new Date(Date.UTC(2000, month - 1, 1))))

// Numéro de semaine ISO 8601 (la semaine commence le lundi ; la semaine 1 contient le premier jeudi).
export function toIsoWeek(date: Date) {
  const day = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  )
  const weekday = day.getUTCDay() || 7
  day.setUTCDate(day.getUTCDate() + 4 - weekday)
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1)
  return Math.ceil(((day.getTime() - yearStart) / 86_400_000 + 1) / 7)
}

// La part de chaque zone dans le total (0 à 1) ; toutes à 0 quand le mois n'a rien rapporté.
export function toShares<T extends { amount: number }>(zones: T[]) {
  const total = zones.reduce((sum, zone) => sum + zone.amount, 0)
  return zones.map((zone) => ({
    ...zone,
    share: total === 0 ? 0 : zone.amount / total,
  }))
}
