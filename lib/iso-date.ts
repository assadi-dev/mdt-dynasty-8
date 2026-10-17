// Dates calendaires `AAAA-MM-JJ` (colonne `date` de Postgres, sans heure ni fuseau) ⇄ `Date`
// locale d'un sélecteur de date. Jamais `toISOString()` : il convertit en UTC et, dans un
// fuseau en avance sur UTC (France), « 12 avril, 00:00 » deviendrait le 11 avril.

// Minuit local du jour donné ; undefined si la chaîne n'est pas une vraie date (« 2026-02-31 »).
export function parseIsoDate(value: string | null | undefined) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "")
  if (!match) return undefined
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  const exists =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  return exists ? date : undefined
}

export function toIsoDate(date: Date) {
  const year = String(date.getFullYear()).padStart(4, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

// Bornes du sélecteur d'une date de naissance : de 1900 à aujourd'hui (une date future est
// refusée par le DTO), ouvert 30 ans en arrière tant qu'aucune date n'est choisie.
export function birthDatePickerBounds(now: Date = new Date()) {
  return {
    minDate: new Date(1900, 0, 1),
    maxDate: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    defaultMonth: new Date(now.getFullYear() - 30, 0, 1),
  }
}

// « 12 avril 1994 »
export function formatIsoDateLong(date: Date) {
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}
