import { parseIsoDate, toIsoDate } from "@/lib/iso-date"

import { formatShortDate } from "./dashboard.utils"

// La période du tableau de bord : des jours `AAAA-MM-JJ` (les paramètres `from` et `to` de
// `GET /api/v1/dashboard/kpis`), bornes comprises. Une borne `null` ne limite pas ; sans aucune, tous les contrats
// comptent. Elle borne les contrats par leur date de début, comme l'API.
export type DashboardPeriod = { from: string | null; to: string | null }

export const NO_PERIOD: DashboardPeriod = { from: null, to: null }

export const hasPeriod = (period: DashboardPeriod) =>
  period.from !== null || period.to !== null

// Les périodes prédéfinies, dans l'ordre où le sélecteur les propose.
export const PERIOD_PRESETS = [
  "today",
  "last7",
  "last30",
  "thisWeek",
  "thisMonth",
  "lastMonth",
  "thisYear",
] as const
export type PeriodPresetId = (typeof PERIOD_PRESETS)[number]

// La période de la page quand l'URL n'en dit rien : la semaine en cours, du lundi à aujourd'hui (changé le 11/11/2026,
// c'étaient les 7 derniers jours). « Toute la période » est un choix explicite (`?period=all`) ; sans `from` ni `to`,
// c'est l'API qui renvoie tout, pas la page.
export const DEFAULT_PRESET: PeriodPresetId = "thisWeek"

const day = (year: number, month: number, date: number) =>
  toIsoDate(new Date(year, month, date))

// Les bornes d'une période prédéfinie, jour d'aujourd'hui compris (un contrat ne commence pas dans le futur : la fin
// d'une période en cours est « aujourd'hui »). La semaine commence le lundi.
export function presetPeriod(
  id: PeriodPresetId,
  today: Date
): DashboardPeriod & { from: string; to: string } {
  const year = today.getFullYear()
  const month = today.getMonth()
  const date = today.getDate()
  const to = day(year, month, date)

  switch (id) {
    case "today":
      return { from: to, to }
    case "last7":
      return { from: day(year, month, date - 6), to }
    case "last30":
      return { from: day(year, month, date - 29), to }
    case "thisWeek":
      return { from: day(year, month, date - ((today.getDay() + 6) % 7)), to }
    case "thisMonth":
      return { from: day(year, month, 1), to }
    case "lastMonth":
      // Le jour 0 d'un mois est le dernier du précédent.
      return { from: day(year, month - 1, 1), to: day(year, month, 0) }
    case "thisYear":
      return { from: day(year, 0, 1), to }
  }
}

// La période prédéfinie que `period` recouvre exactement aujourd'hui (le libellé du bouton), sinon `null`. Quand
// plusieurs se confondent (le lundi, « Cette semaine » et « Aujourd'hui » ; le 1er du mois, « Ce mois-ci » et
// « Aujourd'hui »), la période par défaut l'emporte, puis la première de la liste : le bouton et la liste disent
// « Cette semaine » le lundi, et la choisir y remet l'URL au propre.
export function matchPreset(
  period: DashboardPeriod,
  today: Date
): PeriodPresetId | null {
  return (
    [DEFAULT_PRESET, ...PERIOD_PRESETS].find((id) => {
      const preset = presetPeriod(id, today)
      return preset.from === period.from && preset.to === period.to
    }) ?? null
  )
}

// La période qu'on lit dans l'URL : une borne qui n'est pas un vrai jour est ignorée, et un début après la fin
// annule tout (l'API répondrait 400, la page préfère afficher tout).
export function sanitizePeriod(
  from: string | null | undefined,
  to: string | null | undefined
): DashboardPeriod {
  const validFrom = parseIsoDate(from) ? (from ?? null) : null
  const validTo = parseIsoDate(to) ? (to ?? null) : null
  if (validFrom && validTo && validFrom > validTo) return NO_PERIOD
  return { from: validFrom, to: validTo }
}

// « 14/09/2026 – 30/09/2026 », « Depuis le 14/09/2026 », « 14/09/2026 » (un seul jour).
export function formatPeriodRange(
  period: DashboardPeriod,
  texts: { since: string; until: string }
) {
  const { from, to } = period
  if (from && to) {
    return from === to
      ? formatShortDate(from)
      : `${formatShortDate(from)} – ${formatShortDate(to)}`
  }
  if (from) return `${texts.since} ${formatShortDate(from)}`
  if (to) return `${texts.until} ${formatShortDate(to)}`
  return ""
}

// `period=all` : « Toute la période », ni `from` ni `to`.
export const ALL_PERIODS_PARAM = "all"

export type PeriodParams = {
  from: string | null
  to: string | null
  period: typeof ALL_PERIODS_PARAM | null
}

// Ce que dit l'URL : `period=all` (tout), des jours valides, sinon la période par défaut. `preset` nomme la période
// quand on la connaît sans horloge (la page rendue côté serveur n'a pas celle du lecteur) : la valeur par défaut.
export function resolvePeriod(
  params: PeriodParams,
  today: Date
): { period: DashboardPeriod; preset: PeriodPresetId | null } {
  if (params.period === ALL_PERIODS_PARAM) {
    return { period: NO_PERIOD, preset: null }
  }
  const explicit = sanitizePeriod(params.from, params.to)
  if (hasPeriod(explicit)) return { period: explicit, preset: null }
  return { period: presetPeriod(DEFAULT_PRESET, today), preset: DEFAULT_PRESET }
}

// Ce qu'on écrit dans l'URL pour une période choisie : « Toute la période » s'écrit `period=all`, la période par
// défaut n'écrit rien (l'URL reste propre, et suit le jour qui passe), toute autre ses deux jours.
export function toPeriodParams(
  next: DashboardPeriod,
  today: Date
): PeriodParams {
  if (!hasPeriod(next)) {
    return { from: null, to: null, period: ALL_PERIODS_PARAM }
  }
  if (matchPreset(next, today) === DEFAULT_PRESET) {
    return { from: null, to: null, period: null }
  }
  return { from: next.from, to: next.to, period: null }
}
