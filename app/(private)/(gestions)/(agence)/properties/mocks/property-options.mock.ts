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

// SIMULATION des listes de choix du formulaire d'un bien (types de propriété, catégories), pour
// travailler sans base et pour les tests. Ce dossier n'est importé que par
// `services/property-options.api.ts` (jamais par un composant ou un hook). Les types sont ceux que
// `pnpm db:seed` crée ; aucune valeur de départ n'est connue pour les catégories
// (`decisions/types-et-categories-de-biens.md`) : les trois ci-dessous sont inventées.

// Les routes des types et des catégories existent : la voie réseau (les vraies listes de la base) est le
// comportement par défaut, quel que soit le drapeau des biens (`USE_PROPERTIES_MOCK`). Le mock sert aux
// tests, qui n'ont pas de serveur, et à `NEXT_PUBLIC_USE_PROPERTY_OPTIONS_MOCK=true` (un éditeur sans base).
export const USE_PROPERTY_OPTIONS_MOCK =
  process.env.NODE_ENV === "test" ||
  process.env.NEXT_PUBLIC_USE_PROPERTY_OPTIONS_MOCK === "true"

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

export const mockTypeId = (index: number) =>
  `mock-property-type-${String(index + 1).padStart(3, "0")}`

export const mockCategoryId = (index: number) =>
  `mock-property-category-${String(index + 1).padStart(3, "0")}`

// Les types ont été créés jour après jour jusqu'à aujourd'hui.
const TYPES: PropertyType[] = TYPE_NAMES.map((name, index) => {
  const createdAt = new Date(Date.now() - (TYPE_NAMES.length - index) * DAY_MS)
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
  const createdAt = new Date(
    Date.now() - (CATEGORY_NAMES.length - index) * DAY_MS
  )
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

const COMPARATORS = {
  position: (a: PropertyType, b: PropertyType) => a.position - b.position,
  name: (a: PropertyType, b: PropertyType) =>
    a.name.localeCompare(b.name, "fr"),
  createdAt: (a: PropertyType, b: PropertyType) =>
    a.createdAt.getTime() - b.createdAt.getTime(),
  updatedAt: (a: PropertyType, b: PropertyType) =>
    a.updatedAt.getTime() - b.updatedAt.getTime(),
} satisfies Record<string, (a: PropertyType, b: PropertyType) => number>

const CATEGORY_COMPARATORS = {
  name: (a: PropertyCategory, b: PropertyCategory) =>
    a.name.localeCompare(b.name, "fr"),
  createdAt: (a: PropertyCategory, b: PropertyCategory) =>
    a.createdAt.getTime() - b.createdAt.getTime(),
  updatedAt: (a: PropertyCategory, b: PropertyCategory) =>
    a.updatedAt.getTime() - b.updatedAt.getTime(),
} satisfies Record<string, (a: PropertyCategory, b: PropertyCategory) => number>

export const PropertyOptionsMock = {
  async listTypes(query: ListPropertyTypesDto = {}) {
    await wait()
    const params = unwrap(listPropertyTypesSchema.safeParse(query))
    const direction = params.orderDirection === "asc" ? 1 : -1
    const compare = COMPARATORS[params.orderBy]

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
    const compare = CATEGORY_COMPARATORS[params.orderBy]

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
  // fera le service (qui passera par `PropertyTypesServicesImpl` et
  // `PropertyCategoriesServicesImpl`).
  hasType: (id: string) => TYPES.some((type) => type.id === id),
  hasCategory: (id: string) =>
    CATEGORIES.some((category) => category.id === id),
}
