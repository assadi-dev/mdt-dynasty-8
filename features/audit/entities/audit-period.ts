import { dayStart } from "@/core/dates"

// La période des indicateurs de « Mes activités » : une plage de jours `AAAA-MM-JJ`, bornes comprises, à l'heure du serveur (comme les jours du
// journal, `from` / `to`). Une borne absente ne limite pas. La période **précédente** a la même durée et touche la période demandée : c'est
// celle de l'écart des indicateurs. Sans début (« toute la période », ou « jusqu'au »), il n'y a pas de période précédente : `null`.

const DAY_MS = 24 * 60 * 60 * 1000

// `to` est exclu ; `null` : sans borne.
export type ActivityWindow = { from: Date | null; to: Date | null }

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

export function activityWindows(
  range: { from?: string; to?: string },
  now: Date = new Date()
): { current: ActivityWindow; previous: { from: Date; to: Date } | null } {
  // `to` couvre son jour entier : minuit du lendemain, exclu.
  const current: ActivityWindow = {
    from: range.from ? dayStart(range.from) : null,
    to: range.to ? dayStart(range.to, 1) : null,
  }
  if (!current.from) return { current, previous: null }

  // Une plage ouverte à droite court jusqu'à la fin d'aujourd'hui.
  const end = current.to ?? addDays(now, 1)
  // Un changement d'heure décale d'une heure : on compte en jours, arrondis.
  const days = Math.max(
    1,
    Math.round((end.getTime() - current.from.getTime()) / DAY_MS)
  )
  return {
    current,
    previous: { from: addDays(current.from, -days), to: current.from },
  }
}
