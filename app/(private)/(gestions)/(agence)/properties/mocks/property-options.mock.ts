import type { z } from "zod"

import { toPaginated } from "@/core/params"
import {
  listPropertyCategoriesSchema,
  type ListPropertyCategoriesDto,
  type PropertyCategory,
} from "@/features/property-categories/dto/schema"
import {
  listPropertyTypesSchema,
  type ListPropertyTypesDto,
  type PropertyType,
} from "@/features/property-types/dto/schema"
import { ValidationError } from "@/lib/errors"

// SIMULATION des listes de choix du formulaire d'un bien (types, catégories), pour travailler
// sans base et pour les tests. Ce dossier n'est importé que par `services/property-options.api.ts`
// (jamais par un composant ou un hook). Les types sont ceux que `pnpm db:seed` crée ; aucune valeur
// de départ n'est connue pour les catégories (`decisions/types-et-categories-de-biens.md`) : les
// trois ci-dessous sont inventées.

const DAY_MS = 24 * 60 * 60 * 1000

// Dans l'ordre d'affichage de la V1 : leur rang est leur `position`.
const TYPE_NAMES = [
  "Appartement",
  "Garage",
  "Décorations Proposées",
  "Entrepot",
  "Sous sol",
  "Prestige Sud",
  "Prestige Nord",
  "Maisons Grapeseed",
  "Maisons Ouvertes Sud",
  "Bureau",
]

const CATEGORY_NAMES = ["Résidentiel", "Commercial", "Prestige"]

const LATENCY_MS = process.env.NODE_ENV === "test" ? 0 : 200

const idOf = (prefix: string, index: number) =>
  `${prefix}-${String(index + 1).padStart(3, "0")}`

export const mockTypeId = (index: number) => idOf("mock-property-type", index)
export const mockCategoryId = (index: number) =>
  idOf("mock-property-category", index)

// Les entités ont été créées jour après jour jusqu'à aujourd'hui.
const dateOf = (index: number, total: number) =>
  new Date(Date.now() - (total - index) * DAY_MS)

const TYPES: PropertyType[] = TYPE_NAMES.map((name, index) => {
  const createdAt = dateOf(index, TYPE_NAMES.length)
  return {
    id: mockTypeId(index),
    name,
    position: index + 1,
    isVisible: true,
    createdAt,
    updatedAt: createdAt,
  }
})

const CATEGORIES: PropertyCategory[] = CATEGORY_NAMES.map((name, index) => {
  const createdAt = dateOf(index, CATEGORY_NAMES.length)
  return { id: mockCategoryId(index), name, createdAt, updatedAt: createdAt }
})

const wait = () =>
  LATENCY_MS > 0
    ? new Promise<void>((resolve) => setTimeout(resolve, LATENCY_MS))
    : Promise.resolve()

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

type Sortable = { name: string; createdAt: Date; updatedAt: Date }

// Les colonnes de tri communes aux deux listes ; les types y ajoutent `position`.
const BASE_COMPARATORS = {
  name: (a: Sortable, b: Sortable) => a.name.localeCompare(b.name, "fr"),
  createdAt: (a: Sortable, b: Sortable) =>
    a.createdAt.getTime() - b.createdAt.getTime(),
  updatedAt: (a: Sortable, b: Sortable) =>
    a.updatedAt.getTime() - b.updatedAt.getTime(),
}

export const PropertyOptionsMock = {
  async listTypes(query: ListPropertyTypesDto = {}) {
    await wait()
    const params = unwrap(listPropertyTypesSchema.safeParse(query))
    const direction = params.orderDirection === "asc" ? 1 : -1
    const compare =
      params.orderBy === "position"
        ? (a: PropertyType, b: PropertyType) => a.position - b.position
        : BASE_COMPARATORS[params.orderBy]

    const matching = TYPES.filter(
      (type) =>
        params.isVisible === undefined || type.isVisible === params.isVisible
    ).sort((a, b) => direction * compare(a, b) || a.id.localeCompare(b.id))

    const start = (params.page - 1) * params.pageSize
    return toPaginated(
      matching.slice(start, start + params.pageSize),
      matching.length,
      params
    )
  },

  async listCategories(query: ListPropertyCategoriesDto = {}) {
    await wait()
    const params = unwrap(listPropertyCategoriesSchema.safeParse(query))
    const direction = params.orderDirection === "asc" ? 1 : -1
    const compare = BASE_COMPARATORS[params.orderBy]

    const matching = [...CATEGORIES].sort(
      (a, b) => direction * compare(a, b) || a.id.localeCompare(b.id)
    )

    const start = (params.page - 1) * params.pageSize
    return toPaginated(
      matching.slice(start, start + params.pageSize),
      matching.length,
      params
    )
  },

  // Un identifiant de type ou de catégorie du mock : le mock des biens refuse les autres, comme le
  // fera le service (qui passera par `PropertyTypesServicesImpl`).
  hasType: (id: string) => TYPES.some((type) => type.id === id),
  hasCategory: (id: string) =>
    CATEGORIES.some((category) => category.id === id),
}
