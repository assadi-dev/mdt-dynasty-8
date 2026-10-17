import {
  ACTIVITIES_PAGE_SIZE,
  type Activity,
  type ActivityPage,
  type ActivityPeriod,
  type ActivitySummary,
  type ActivityType,
} from "../dto/schema"

// SIMULATION : le journal d'audit n'existe pas encore (pas de table, pas d'écriture des
// actions sensibles) et les ventes, locations, biens et clients non plus. Ce mock rejoue
// le journal de la maquette « Mon profil » ; les dates sont calculées à partir de `now`
// pour que « Aujourd'hui » et « Hier » restent vrais. Il garde la forme async du futur
// repository : `services.ts` ne change pas le jour du branchement.

const MOCK_DELAY_MS = 150

const PERIOD_DAYS: Record<ActivityPeriod, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
}

const DAY_MS = 24 * 60 * 60 * 1000

type Seed = {
  daysAgo: number
  time: string
  type: ActivityType
  title: string
  description: string
  amount?: { value: number; perMonth?: boolean }
}

// De la plus récente à la plus ancienne.
const SEEDS: Seed[] = [
  {
    daysAgo: 0,
    time: "11:20",
    type: "sale",
    title: "Vente conclue — Villa Vespucci Beach",
    description: "Client : Malick Drake · Del Perro",
    amount: { value: 1_250_000 },
  },
  {
    daysAgo: 0,
    time: "10:05",
    type: "property",
    title: "Bien ajouté — Appartement Alta Street",
    description: "Brouillon · étape 3 sur 4",
  },
  {
    daysAgo: 0,
    time: "09:42",
    type: "account",
    title: "Connexion au back-office",
    description: "Chrome · macOS",
  },
  {
    daysAgo: 1,
    time: "17:48",
    type: "rental",
    title: "Location signée — Loft Vinewood Hills",
    description: "Client : Franklin Clinton · 3 mois",
    amount: { value: 12_500, perMonth: true },
  },
  {
    daysAgo: 1,
    time: "15:12",
    type: "client",
    title: "Fiche client modifiée — Lamar Davis",
    description: "Numéro de téléphone mis à jour",
  },
  {
    daysAgo: 1,
    time: "14:30",
    type: "property",
    title: "Photos ajoutées — Villa Rockford",
    description: "8 photos · photo de couverture définie",
  },
  {
    daysAgo: 3,
    time: "18:20",
    type: "client",
    title: "Visite planifiée — Penthouse Eclipse Tower",
    description: "Jeudi à 16:00 · Client : Trevor Philips",
  },
  {
    daysAgo: 3,
    time: "18:02",
    type: "account",
    title: "Mot de passe modifié",
    description: "Sécurité du compte",
  },
  {
    daysAgo: 4,
    time: "16:40",
    type: "sale",
    title: "Vente conclue — Manoir Richman",
    description: "Client : Amanda De Santa · Richman",
    amount: { value: 2_900_000 },
  },
  {
    daysAgo: 4,
    time: "11:15",
    type: "client",
    title: "Nouveau client — Jimmy De Santa",
    description: "Recherche : appartement · budget 400 000 $",
  },
  {
    daysAgo: 5,
    time: "19:05",
    type: "rental",
    title: "Location signée — Studio Strawberry",
    description: "Client : Chop Taylor · 6 mois",
    amount: { value: 3_200, perMonth: true },
  },
  {
    daysAgo: 6,
    time: "13:50",
    type: "property",
    title: "Bien modifié — Duplex Mirror Park",
    description: "Prix et description mis à jour",
  },
  {
    daysAgo: 8,
    time: "17:25",
    type: "rental",
    title: "Location signée — Maison Grove Street",
    description: "Client : Carl Johnson · 12 mois",
    amount: { value: 4_800, perMonth: true },
  },
  {
    daysAgo: 9,
    time: "10:30",
    type: "client",
    title: "Fiche client modifiée — Michael De Santa",
    description: "Adresse mise à jour",
  },
  {
    daysAgo: 11,
    time: "15:45",
    type: "sale",
    title: "Vente conclue — Penthouse Eclipse Tower",
    description: "Client : Trevor Philips · Vinewood",
    amount: { value: 1_780_000 },
  },
  {
    daysAgo: 12,
    time: "09:55",
    type: "account",
    title: "Connexion au back-office",
    description: "Firefox · Windows",
  },
  {
    daysAgo: 14,
    time: "16:10",
    type: "property",
    title: "Bien ajouté — Loft Vinewood Hills",
    description: "Publié sur le catalogue",
  },
  {
    daysAgo: 16,
    time: "14:20",
    type: "rental",
    title: "Location signée — Appartement Alta Street",
    description: "Client : Ron Jakowski · 3 mois",
    amount: { value: 2_700, perMonth: true },
  },
  {
    daysAgo: 18,
    time: "11:00",
    type: "client",
    title: "Nouveau client — Lester Crest",
    description: "Recherche : local commercial",
  },
  {
    daysAgo: 21,
    time: "18:35",
    type: "sale",
    title: "Vente conclue — Villa Rockford",
    description: "Client : Denise Clinton · Rockford Hills",
    amount: { value: 960_000 },
  },
  {
    daysAgo: 22,
    time: "13:10",
    type: "client",
    title: "Fiche client modifiée — Floyd Hebert",
    description: "Notes de suivi ajoutées",
  },
  {
    daysAgo: 24,
    time: "10:15",
    type: "property",
    title: "Photos ajoutées — Manoir Richman",
    description: "12 photos · galerie complétée",
  },
  {
    daysAgo: 27,
    time: "17:00",
    type: "rental",
    title: "Location signée — Bungalow Vespucci",
    description: "Client : Tracey De Santa · 6 mois",
    amount: { value: 3_900, perMonth: true },
  },
  {
    daysAgo: 29,
    time: "09:30",
    type: "account",
    title: "Connexion au back-office",
    description: "Chrome · Windows",
  },
]

// Indicateurs par période : valeur et écart avec la période précédente.
const KPIS: Record<ActivityPeriod, ActivitySummary["kpis"]> = {
  "7d": [
    { key: "sales", value: 2, delta: 1 },
    { key: "rentals", value: 3, delta: 0 },
    { key: "properties", value: 2, delta: 1 },
    { key: "clients", value: 5, delta: 2 },
  ],
  "30d": [
    { key: "sales", value: 6, delta: 2 },
    { key: "rentals", value: 11, delta: 4 },
    { key: "properties", value: 4, delta: 0 },
    { key: "clients", value: 18, delta: 3 },
  ],
  "90d": [
    { key: "sales", value: 17, delta: 5 },
    { key: "rentals", value: 29, delta: -3 },
    { key: "properties", value: 12, delta: 2 },
    { key: "clients", value: 47, delta: 9 },
  ],
}

const wait = () => new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS))

// Sans casse ni accents : « Eclipse » trouve « éclipse ».
function normalizeFactory(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
}

function activitiesFactory(now: Date): Activity[] {
  return SEEDS.map((seed, index) => {
    const [hours, minutes] = seed.time.split(":").map(Number)
    const occurredAt = new Date(now.getTime() - seed.daysAgo * DAY_MS)
    occurredAt.setHours(hours, minutes, 0, 0)
    return {
      id: `activity-${String(index + 1).padStart(3, "0")}`,
      type: seed.type,
      title: seed.title,
      description: seed.description,
      amount: seed.amount
        ? { value: seed.amount.value, perMonth: seed.amount.perMonth ?? false }
        : null,
      occurredAt,
    }
  })
}

export type ActivityMockQuery = {
  type: "all" | ActivityType
  search: string
  period: ActivityPeriod
  offset: number
}

export const ActivitiesMock = {
  async list(
    query: ActivityMockQuery,
    now: Date = new Date()
  ): Promise<ActivityPage> {
    await wait()
    // Fenêtre en jours calendaires : « 7 jours » = aujourd'hui et les 6 jours précédents.
    const since = new Date(
      now.getTime() - (PERIOD_DAYS[query.period] - 1) * DAY_MS
    )
    since.setHours(0, 0, 0, 0)
    const search = normalizeFactory(query.search)
    const matching = activitiesFactory(now).filter(
      (activity) =>
        activity.occurredAt >= since &&
        (query.type === "all" || activity.type === query.type) &&
        (search === "" ||
          normalizeFactory(
            `${activity.title} ${activity.description}`
          ).includes(search))
    )
    const items = matching.slice(
      query.offset,
      query.offset + ACTIVITIES_PAGE_SIZE
    )
    const next = query.offset + items.length
    return {
      items,
      total: matching.length,
      nextOffset: next < matching.length ? next : null,
    }
  },

  async summary(period: ActivityPeriod): Promise<ActivitySummary> {
    await wait()
    return { period, kpis: KPIS[period] }
  },
}
