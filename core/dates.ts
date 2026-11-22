import { z } from "zod"

// Plancher d'une date de création imposée : avant, c'est une erreur de saisie, pas une date de la V1 (2024) ni d'après.
export const CREATED_AT_MIN = new Date("2000-01-01T00:00:00.000Z")

// Tolérance sur l'horloge de l'appelant : une date de création « dans le futur » de quelques minutes est un décalage
// d'horloge, pas une erreur.
const CLOCK_SKEW_MS = 5 * 60 * 1000

// La date de création d'une ligne reprise d'une autre source (l'outil d'import de la V1) : un texte ISO 8601
// (« 2026-04-09T23:34:30.000Z »), jamais dans le futur ni avant `CREATED_AT_MIN`. Facultative dans les DTO de création
// (`createdAt: createdAtSchema.optional()`) : absente, la base date la ligne de sa création. Reste un **texte** en
// entrée comme en sortie (le formulaire de création reprend le même schéma : pas de transformation) ; `creationDates`
// en fait la `Date` à écrire.
export const createdAtSchema = z.iso
  .datetime({ offset: true, error: "Date de création invalide." })
  .refine((value) => new Date(value) >= CREATED_AT_MIN, {
    error: "Date de création trop ancienne.",
  })
  .refine((value) => new Date(value).getTime() <= Date.now() + CLOCK_SKEW_MS, {
    error: "La date de création ne peut pas être dans le futur.",
  })

// Les colonnes d'horodatage d'une ligne créée avec une date de création imposée : `createdAt` et `updatedAt` (une
// ligne reprise n'a pas été modifiée aujourd'hui). Rien (l'objet vide) sans date : la base pose les siennes.
export function creationDates(createdAt: string | undefined) {
  if (!createdAt) return {}
  const date = new Date(createdAt)
  return { createdAt: date, updatedAt: date }
}

// Minuit, heure du serveur, du jour « AAAA-MM-JJ » (déjà validé par `dayParam`), décalé de `offsetDays` jours. Une période de jours se
// borne par `from` à minuit et `to` au lendemain à minuit, exclu (`to` couvre son jour entier). Le tableau de bord et le journal d'audit
// lisent leurs périodes ainsi.
export function dayStart(day: string, offsetDays = 0) {
  const [year, month, date] = day.split("-").map(Number)
  return new Date(year, month - 1, date + offsetDays)
}

// « 2026-09-14 », en heure du serveur (`toISOString` donnerait la date UTC, parfois la veille) : le jour d'une date, au format de
// `dayParam`.
export function toDayString(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}
