import type { ZoneRevenue } from "../types/dashboard"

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

const NUMERIC_DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})
const PLURAL_RULES = new Intl.PluralRules("fr-FR")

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

// « 19-09-2026 à 01:42 », à l'heure du lecteur (la date d'une opération, comme dans la maquette).
export const formatTransactionDate = (date: Date) =>
  `${NUMERIC_DATE_FORMAT.format(date).replaceAll("/", "-")} à ${formatTime(date)}`

// Le singulier pour 0 et 1, le pluriel au-delà (règle du français) : « 0 vente », « 1 location », « 15 locations ».
export const pluralize = (
  count: number,
  forms: { one: string; other: string }
) => (PLURAL_RULES.select(count) === "one" ? forms.one : forms.other)

// « Sam 19 sept 2026 » : jour et mois abrégés, sans point.
export const formatDayLabel = (date: Date) =>
  capitalize(
    DAY_PARTS_FORMAT.formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => part.value.replace(/\.$/, ""))
      .join(" ")
  )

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

// La part de chaque élément dans le total (0 à 1) ; toutes à 0 quand le mois n'a rien rapporté.
export function toShares<T extends { amount: number }>(items: T[]) {
  const total = items.reduce((sum, item) => sum + item.amount, 0)
  return items.map((item) => ({
    ...item,
    share: total === 0 ? 0 : item.amount / total,
  }))
}

// Les secteurs que la carte du CA par secteur affiche. `selectedIds` vide : tous. Une sélection qui ne contient que
// des secteurs disparus (supprimés depuis) vaut « tous » : la carte n'est jamais vide à cause d'un choix périmé.
// La part de chaque secteur se calcule sur le CA de **tous** les secteurs, pas sur celui des secteurs choisis : les
// barres gardent leur longueur quand on coche ou décoche un secteur (un secteur seul ne serait sinon jamais qu'à
// 100 %). `leaderId` : le secteur affiché qui rapporte le plus, aucun si aucun n'a rien rapporté.
export function toZoneRevenue(zones: ZoneRevenue[], selectedIds: string[]) {
  const known = new Set(zones.map((zone) => zone.zoneId))
  const chosen = new Set(selectedIds.filter((id) => known.has(id)))
  const items = toShares(zones).filter(
    (zone) => chosen.size === 0 || chosen.has(zone.zoneId)
  )
  const leaderId = items.reduce<(typeof items)[number] | undefined>(
    (best, item) => (item.amount > (best?.amount ?? 0) ? item : best),
    undefined
  )?.zoneId
  return { items, leaderId, isEmpty: leaderId === undefined }
}
