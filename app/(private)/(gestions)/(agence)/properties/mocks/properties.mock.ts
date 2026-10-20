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
import type {
  PropertyPhoto,
  PropertyPhotoInput,
} from "@/features/property-photos/dto/schema"
import { ValidationError } from "@/lib/errors"

import type { PhotoUploadOutcome } from "../types/property"
import {
  mockCategoryId,
  mockTypeId,
  PropertyOptionsMock,
  USE_PROPERTY_OPTIONS_MOCK,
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

// Une photo fictive, telle que le formulaire l'envoie (l'id du média, son nom, un aperçu) : un dégradé
// en SVG, sans fichier à servir.
function mockPhoto(id: string, name: string, hue: number): PropertyPhotoInput {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 55% 38%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360} 60% 14%)"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/></svg>`
  return {
    id,
    name,
    url: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
  }
}

// Les photos d'un bien, telles que la feature `property-photos` les rend : un rang (la première est la
// couverture). Elles viennent de la création : la modification ne les touche pas, comme avec l'API.
function toPhotos(inputs: PropertyPhotoInput[]): PropertyPhoto[] {
  return inputs.map((photo, index) => ({
    id: photo.id,
    name: photo.name ?? photo.id,
    position: index + 1,
    url: photo.url,
  }))
}

// Le bien tel que le service le rend, d'après les données validées d'une création.
function toProperty(
  id: string,
  { photos, ...fields }: ReturnType<typeof validateCreate>,
  now: Date
): Property {
  return {
    id,
    ...fields,
    photos: toPhotos(photos),
    createdAt: now,
    updatedAt: now,
  }
}

type SeedProperty = CreatePropertyDto

const SEED: SeedProperty[] = [
  {
    name: "Villa Vespucci Beach",
    typeId: mockTypeId(0),
    categoryId: mockCategoryId(2),
    tagline: "Villa pieds dans l'eau, vue sur la baie",
    isFurnished: true,
    chestType: "chest",
    chestCapacity: 250,
    description:
      "Villa contemporaine les pieds dans l'eau, grande terrasse et accès direct à la plage.",
    address: "4 Vespucci Boulevard, Del Perro",
    mapView: {
      x: -1265.42,
      y: -812.77,
      // Le cadrage laissé par l'agent : décalé du repère, zoomé, sans arrondi.
      center: [-1266.28861003861, -811.585365853658],
      zoom: 5,
    },
    commercialMode: "both",
    rentalPrice: 250,
    salePrice: 30000,
    isOnline: true,
    isAvailable: true,
    photos: [
      mockPhoto("mock-photo-001", "facade.jpg", 24),
      mockPhoto("mock-photo-002", "piscine.jpg", 200),
      mockPhoto("mock-photo-003", "salon.jpg", 340),
    ],
  },
  {
    name: "Loft Vinewood Hills",
    typeId: mockTypeId(0),
    categoryId: mockCategoryId(0),
    tagline: "Grand loft lumineux sur les collines",
    isFurnished: false,
    chestType: "onRequest",
    chestCapacity: null,
    description:
      "Plateau ouvert de 120 m², baies vitrées, vue sur les collines.",
    address: "3677 Whispymound Drive, Vinewood",
    mapView: { x: -174.5, y: 502.1, center: [-174.5, 502.1], zoom: 4 },
    commercialMode: "sale",
    salePrice: 450000,
    isOnline: true,
    isAvailable: true,
    photos: [mockPhoto("mock-photo-004", "loft.jpg", 280)],
  },
  {
    name: "Garage Strawberry",
    typeId: mockTypeId(1),
    categoryId: mockCategoryId(1),
    tagline: "Garage double près de l'avenue",
    isFurnished: false,
    chestType: "none",
    chestCapacity: null,
    description: "",
    address: "1120 Strawberry Avenue, Strawberry",
    commercialMode: "rental",
    rentalPrice: 90,
    isOnline: true,
    isAvailable: false,
    photos: [mockPhoto("mock-photo-005", "garage.jpg", 120)],
  },
  {
    name: "Bureau Downtown",
    typeId: mockTypeId(9),
    categoryId: mockCategoryId(1),
    tagline: "Plateau de bureaux au cœur de Downtown",
    isFurnished: true,
    chestType: "onRequest",
    chestCapacity: null,
    description: "",
    address: "412 Eclipse Boulevard, Downtown",
    mapView: { x: 98.3, y: -211.9, center: [98.3, -211.9], zoom: 4 },
    commercialMode: "both",
    rentalPrice: 320,
    salePrice: 120000,
    isOnline: true,
    isAvailable: true,
    photos: [mockPhoto("mock-photo-006", "bureau.jpg", 210)],
  },
  {
    name: "Maison Grapeseed",
    typeId: mockTypeId(7),
    categoryId: mockCategoryId(0),
    tagline: "Petite maison de campagne à rénover",
    isFurnished: false,
    chestType: "none",
    chestCapacity: null,
    description: "",
    address: "18 Grapeseed Main Street, Grapeseed",
    mapView: { x: 1702.6, y: 4818.2, center: [1702.6, 4818.2], zoom: 4 },
    commercialMode: "sale",
    salePrice: 210000,
    isOnline: false,
    isAvailable: false,
    photos: [mockPhoto("mock-photo-007", "maison.jpg", 80)],
  },
]

const DAY_MS = 24 * 60 * 60 * 1000

const idOf = (index: number) =>
  `mock-property-${String(index + 1).padStart(3, "0")}`

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

const validateCreate = (dto: CreatePropertyDto) =>
  unwrap(createPropertySchema.safeParse(dto))

// Les biens de départ ont été ajoutés jour après jour jusqu'à aujourd'hui : un bien ajouté ensuite
// est toujours le plus récent.
function seedProperties(): Property[] {
  const now = Date.now()
  return SEED.map((dto, index) => {
    const createdAt = new Date(now - (SEED.length - index) * DAY_MS)
    return toProperty(idOf(index), validateCreate(dto), createdAt)
  })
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
  photos: property.photos.map((photo) => ({ ...photo })),
  createdAt: new Date(property.createdAt),
  updatedAt: new Date(property.updatedAt),
})

function findIndexOrThrow(id: string) {
  const index = store.findIndex((property) => property.id === id)
  if (index === -1) throw new NotFound(NOT_FOUND)
  return index
}

// Comme le service le fera : un type ou une catégorie inconnus sont refusés (400), pas ignorés. Seulement
// avec les listes simulées : quand le formulaire lit les vraies listes de la base, le mock des biens ne
// connaît pas leurs ids et ne peut pas les juger.
function checkReferences({
  typeId,
  categoryId,
}: {
  typeId: string
  categoryId: string | null
}) {
  if (!USE_PROPERTY_OPTIONS_MOCK) return
  if (!PropertyOptionsMock.hasType(typeId)) {
    throw new BadRequest("Type de propriété introuvable.")
  }
  // La catégorie est facultative : sans elle, rien à vérifier.
  if (categoryId !== null && !PropertyOptionsMock.hasCategory(categoryId)) {
    throw new BadRequest("Catégorie de bien introuvable.")
  }
}

// Le bien sans ses champs de gestion : la forme que `createPropertySchema` attend. Une capacité à 0
// (pas de coffre) redevient un champ vide, comme dans le formulaire.
function toDto({
  id: _id,
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  ...fields
}: Property): CreatePropertyDto {
  return { ...fields, chestCapacity: fields.chestCapacity || null }
}

export const PropertiesMock = {
  async get(id: string) {
    await wait()
    return copy(store[findIndexOrThrow(unwrap(propertyIdSchema.safeParse(id)))])
  },

  async create(dto: CreatePropertyDto) {
    await wait()
    const data = validateCreate(dto)
    checkReferences(data)
    const property = toProperty(idOf(nextIndex++), data, new Date())
    store = [property, ...store]
    return copy(property)
  },

  // L'envoi des photos : aucun fichier ne part, chaque photo garde son id (elle prend celui de son média).
  async uploadPhotos(
    photos: PropertyPhotoInput[]
  ): Promise<PhotoUploadOutcome[]> {
    await wait()
    return photos.map((photo) => ({ ok: true, mediaId: photo.id }))
  },

  async update(id: string, dto: UpdatePropertyDto) {
    await wait()
    const propertyId = unwrap(propertyIdSchema.safeParse(id))
    const changes = unwrap(updatePropertySchema.safeParse(dto))
    const index = findIndexOrThrow(propertyId)
    // Les règles qui lient plusieurs champs se vérifient sur le bien entier, modification faite.
    // `photos`, envoyé, est la liste entière voulue (comme avec l'API) ; absent, les photos ne bougent pas.
    const { photos, ...data } = validateCreate({
      ...toDto(store[index]),
      ...changes,
    })
    checkReferences(data)
    const updated: Property = {
      ...store[index],
      ...data,
      photos: toPhotos(photos),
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
