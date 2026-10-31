import type { z } from "zod"

import { NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import {
  decoratorIdSchema,
  listDecoratorsSchema,
  type Decorator,
  type ListDecoratorsDto,
} from "@/features/decorators/dto/schema"
import { ValidationError } from "@/lib/errors"

// Données fictives, le temps de construire l'affichage. Ce dossier n'est importé que par
// `services/decorators.api.ts` (jamais par un composant ou un hook). Les fonctions respectent la forme
// async et les erreurs des vraies (mêmes schémas de validation, mêmes `NotFound`). Les portraits sont dans
// `public/mocks/decorators/`.

// Un délai réseau simulé, pour voir les squelettes et les états de chargement.
const LATENCY_MS = process.env.NODE_ENV === "test" ? 0 : 350

const NOT_FOUND = "Décorateur introuvable."

type SeedDecorator = [
  firstName: string,
  lastName: string,
  phone: string,
  email: string,
  experience: string,
  averageCreationTime: string,
  decorationType: string,
  photo?: string,
]

// Les cinq premiers sont ceux de la V1 (textes repris tels quels, « x » remplacé par un email vide) ; les
// suivants sont inventés.
const SEED: SeedDecorator[] = [
  [
    "Rose",
    "De Bellombre",
    "555-2901",
    "rosedebellombr@mail.fb",
    "Amateur",
    "Quelques heures / Jours",
    "Pas de type de décoration, est apte à tout style",
    "rose-de-bellombre.jpg",
  ],
  ["Romy", "Lyons", "", "", "", "", "", "romy-lyons.jpg"],
  [
    "Dolly",
    "Montana Spector",
    "555-2020",
    "",
    "Confirmée",
    "Une journée",
    "Appartement",
  ],
  [
    "Siena",
    "Perez",
    "555-1030",
    "",
    "Débutante",
    "Quelques jours",
    "Du tout",
    "siena-perez.jpg",
  ],
  ["Hope", "Heavenly Cook", "555-6966", "", "Experte", "Variable", "Event"],
  [
    "Leon",
    "Varga",
    "555-4412",
    "leon.varga@mail.fb",
    "5 ans d'expérience",
    "2 à 3 jours",
    "Villas et grands espaces, style contemporain",
    "leon-varga.jpg",
  ],
  [
    "Maya",
    "Okafor",
    "555-7781",
    "maya.okafor@mail.fb",
    "Amateur",
    "Quelques heures",
    "Bureaux et commerces",
  ],
  [
    "Jules",
    "Arnaud",
    "555-3150",
    "",
    "Confirmé",
    "Une semaine",
    "Lofts industriels, récupération",
  ],
  [
    "Nina",
    "Castell",
    "",
    "nina.castell@mail.fb",
    "Débutante",
    "",
    "Mariages et soirées privées",
  ],
  [
    "Oscar",
    "Lindqvist",
    "555-9024",
    "",
    "Expert",
    "Quelques jours",
    "Style scandinave, petits espaces",
  ],
  [
    "Lea",
    "Moreau",
    "555-6630",
    "lea.moreau@mail.fb",
    "Amateur",
    "Une journée",
    "Appartements de luxe",
  ],
  [
    "Tyrone",
    "Banks",
    "555-0877",
    "",
    "Confirmé",
    "2 jours",
    "Garages, ateliers et clubs",
  ],
]

const DAY_MS = 24 * 60 * 60 * 1000

const idOf = (index: number) =>
  `mock-decorator-${String(index + 1).padStart(3, "0")}`

// Les décorateurs ont été ajoutés jour après jour jusqu'à aujourd'hui : le premier de la liste est le plus
// ancien.
function seedDecorators(): Decorator[] {
  const now = Date.now()
  return SEED.map(
    (
      [
        firstName,
        lastName,
        phone,
        email,
        experience,
        averageCreationTime,
        decorationType,
        photo,
      ],
      index
    ) => {
      const createdAt = new Date(now - (SEED.length - index) * 3 * DAY_MS)
      return {
        id: idOf(index),
        firstName,
        lastName,
        phone,
        email,
        experience,
        averageCreationTime,
        decorationType,
        photoId: photo ? `mock-media-${index + 1}` : null,
        photoUrl: photo ? `/mocks/decorators/${photo}` : null,
        createdAt,
        updatedAt: createdAt,
      }
    }
  )
}

const store = seedDecorators()

const wait = () =>
  LATENCY_MS > 0
    ? new Promise<void>((resolve) => setTimeout(resolve, LATENCY_MS))
    : Promise.resolve()

// Une copie : l'appelant ne doit pas pouvoir modifier le « serveur » par référence.
const copy = (decorator: Decorator): Decorator => ({
  ...decorator,
  createdAt: new Date(decorator.createdAt),
  updatedAt: new Date(decorator.updatedAt),
})

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

const COMPARATORS = {
  lastName: (a: Decorator, b: Decorator) =>
    a.lastName.localeCompare(b.lastName, "fr"),
  firstName: (a: Decorator, b: Decorator) =>
    a.firstName.localeCompare(b.firstName, "fr"),
  createdAt: (a: Decorator, b: Decorator) =>
    a.createdAt.getTime() - b.createdAt.getTime(),
  updatedAt: (a: Decorator, b: Decorator) =>
    a.updatedAt.getTime() - b.updatedAt.getTime(),
} satisfies Record<string, (a: Decorator, b: Decorator) => number>

// Chaque mot de la recherche se retrouve dans l'un des champs cherchés, comme côté SQL.
function matchesSearch(decorator: Decorator, terms: string[]) {
  const haystack = [
    decorator.firstName,
    decorator.lastName,
    decorator.phone,
    decorator.email,
    decorator.experience,
    decorator.decorationType,
  ].map((value) => value.toLowerCase())
  return terms.every((term) => haystack.some((value) => value.includes(term)))
}

export const DecoratorsMock = {
  async list(query: ListDecoratorsDto = {}) {
    await wait()
    const params = unwrap(listDecoratorsSchema.safeParse(query))
    const terms = params.search.toLowerCase().split(/\s+/).filter(Boolean)
    const direction = params.orderDirection === "asc" ? 1 : -1
    const comparator = COMPARATORS[params.orderBy]

    const matching = store
      .filter((decorator) => matchesSearch(decorator, terms))
      // `id` départage les ex æquo, comme côté SQL.
      .sort((a, b) => direction * comparator(a, b) || a.id.localeCompare(b.id))

    const start = (params.page - 1) * params.pageSize
    const items = matching.slice(start, start + params.pageSize).map(copy)
    return toPaginated(items, matching.length, params)
  },

  async get(id: string) {
    await wait()
    const decoratorId = unwrap(decoratorIdSchema.safeParse(id))
    const decorator = store.find(({ id }) => id === decoratorId)
    if (!decorator) throw new NotFound(NOT_FOUND)
    return copy(decorator)
  },
}
