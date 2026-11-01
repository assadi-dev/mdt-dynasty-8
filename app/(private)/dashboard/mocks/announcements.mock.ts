import { wait } from "@/lib/delay"

import type { Announcement } from "../types/announcements"

// Données fictives : les annonces n'ont ni table ni route d'API (cf. `maquette/decisions/bo-dashboard.md`), la
// page lit donc toujours ce mock. Il n'est importé que par `services/announcements.api.ts` ; sa fonction est async,
// comme le sera la route. Les dates sont relatives à l'appel pour que « il y a 4 mois » le reste.
const LATENCY_MS = process.env.NODE_ENV === "test" ? 0 : 350

const DAY = 24 * 60 * 60 * 1000

export const AnnouncementsMock = {
  async list(): Promise<Announcement[]> {
    await wait(LATENCY_MS)
    const now = Date.now()
    return [
      {
        id: "distribution-des-menus",
        title: "Distribution des menus",
        message: "Tout les contrats ne payent pas, pensez à la compta.",
        kind: "megaphone",
        createdAt: new Date(now - 120 * DAY),
        isNew: true,
      },
      {
        id: "rappel-pointeuse",
        title: "Rappel pointeuse",
        message: "N'oubliez pas de badger en début et fin de service.",
        kind: "bell",
        createdAt: new Date(now - 14 * DAY),
        isNew: true,
      },
    ]
  },
}
