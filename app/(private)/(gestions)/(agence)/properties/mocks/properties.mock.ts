import type { z } from "zod"

import { BadRequest, NotFound } from "@/core/http/http-errors"
import {
  createPropertySchema,
  propertyIdSchema,
  updatePropertySchema,
  type CreatePropertyDto,
  type Property,
  type UpdatePropertyDto,
} from "@/features/properties/dto/schema"
import { ValidationError } from "@/lib/errors"

import {
  mockCategoryId,
  mockTypeId,
  PropertyOptionsMock,
} from "./property-options.mock"

// SIMULATION des biens, pour travailler sans base et pour les tests : ni table, ni service, ni
// route API n'existent encore (`decisions/biens.md`). Ce dossier n'est importé que par
// `services/properties.api.ts` (jamais par un composant ou un hook). Les fonctions respectent la
// forme async et les erreurs des vraies (mêmes schémas de validation, mêmes `NotFound`).

// Tant que les routes `/api/v1/property…` n'existent pas, le mock est le comportement par défaut ;
// `NEXT_PUBLIC_USE_PROPERTIES_MOCK=false` envoie les appels au réseau (l'inverse de `clients`, dont
// la voie réseau existe).
export const USE_PROPERTIES_MOCK =
  process.env.NEXT_PUBLIC_USE_PROPERTIES_MOCK !== "false"

// Un délai réseau simulé, pour voir les squelettes et les états de chargement.
const LATENCY_MS = process.env.NODE_ENV === "test" ? 0 : 350

const NOT_FOUND = "Bien introuvable."

type SeedProperty = [
  name: string,
  typeIndex: number,
  categoryIndex: number | null,
  address: string,
  price: number,
  isPublished: boolean,
  description: string,
]

const SEED: SeedProperty[] = [
  [
    "Loft Vinewood Hills",
    0,
    0,
    "3677 Whispymound Drive",
    450_000,
    true,
    "Grand loft lumineux, vue sur les collines.",
  ],
  [
    "Villa Prestige Sud",
    5,
    2,
    "2874 Hillcrest Avenue",
    1_850_000,
    true,
    "Villa d'exception avec piscine et garage double.",
  ],
  ["Garage Strawberry", 1, null, "1120 Strawberry Avenue", 90_000, false, ""],
  [
    "Bureau Downtown",
    9,
    1,
    "412 Eclipse Boulevard",
    320_000,
    true,
    "Plateau de bureaux au cœur de Downtown.",
  ],
  [
    "Maison Grapeseed",
    7,
    0,
    "18 Grapeseed Main Street",
    210_000,
    false,
    "Petite maison de campagne à rénover.",
  ],
]

const DAY_MS = 24 * 60 * 60 * 1000

const idOf = (index: number) =>
  `mock-property-${String(index + 1).padStart(3, "0")}`

// Les biens de départ ont été ajoutés jour après jour jusqu'à aujourd'hui : un bien ajouté
// ensuite est toujours le plus récent.
function seedProperties(): Property[] {
  const now = Date.now()
  return SEED.map(
    (
      [
        name,
        typeIndex,
        categoryIndex,
        address,
        price,
        isPublished,
        description,
      ],
      index
    ) => {
      const createdAt = new Date(now - (SEED.length - index) * DAY_MS)
      return {
        id: idOf(index),
        name,
        typeId: mockTypeId(typeIndex),
        categoryId: categoryIndex === null ? "" : mockCategoryId(categoryIndex),
        address,
        description,
        price,
        isPublished,
        createdAt,
        updatedAt: createdAt,
      }
    }
  )
}

let store = seedProperties()
let nextIndex = store.length

const wait = () =>
  LATENCY_MS > 0
    ? new Promise<void>((resolve) => setTimeout(resolve, LATENCY_MS))
    : Promise.resolve()

// Une copie : l'appelant ne doit pas pouvoir modifier le « serveur » par référence.
const copy = (property: Property): Property => ({
  ...property,
  createdAt: new Date(property.createdAt),
  updatedAt: new Date(property.updatedAt),
})

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function findIndexOrThrow(id: string) {
  const index = store.findIndex((property) => property.id === id)
  if (index === -1) throw new NotFound(NOT_FOUND)
  return index
}

// Comme le service le fera : un type ou une catégorie inconnus sont refusés (400), pas ignorés.
function checkReferences({
  typeId,
  categoryId,
}: {
  typeId?: string
  categoryId?: string
}) {
  if (typeId !== undefined && !PropertyOptionsMock.hasType(typeId)) {
    throw new BadRequest("Type de bien introuvable.")
  }
  if (categoryId && !PropertyOptionsMock.hasCategory(categoryId)) {
    throw new BadRequest("Catégorie de bien introuvable.")
  }
}

export const PropertiesMock = {
  async get(id: string) {
    await wait()
    return copy(store[findIndexOrThrow(unwrap(propertyIdSchema.safeParse(id)))])
  },

  async create(dto: CreatePropertyDto) {
    await wait()
    const data = unwrap(createPropertySchema.safeParse(dto))
    checkReferences(data)
    const now = new Date()
    const property: Property = {
      id: idOf(nextIndex++),
      ...data,
      createdAt: now,
      updatedAt: now,
    }
    store = [property, ...store]
    return copy(property)
  },

  async update(id: string, dto: UpdatePropertyDto) {
    await wait()
    const propertyId = unwrap(propertyIdSchema.safeParse(id))
    const data = unwrap(updatePropertySchema.safeParse(dto))
    const index = findIndexOrThrow(propertyId)
    checkReferences(data)
    const updated: Property = {
      ...store[index],
      ...data,
      updatedAt: new Date(),
    }
    store = store.map((property, position) =>
      position === index ? updated : property
    )
    return copy(updated)
  },

  async remove(id: string) {
    await wait()
    const index = findIndexOrThrow(unwrap(propertyIdSchema.safeParse(id)))
    store = store.filter((_, position) => position !== index)
  },

  // Remet les données de départ (tests).
  reset() {
    store = seedProperties()
    nextIndex = store.length
  },
}
