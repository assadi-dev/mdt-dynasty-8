import type { z } from "zod"

import { BadRequest, Conflict, NotFound } from "@/core/http/http-errors"
import { MAX_PAGE_SIZE, toPaginated } from "@/core/params"
import {
  createPropertySchema,
  deleteManyPropertiesSchema,
  listPropertiesSchema,
  propertyIdSchema,
  setAvailableManyPropertiesSchema,
  setOnlineManyPropertiesSchema,
  updatePropertySchema,
  type CreatePropertyDto,
  type DeleteManyPropertiesDto,
  type ListPropertiesDto,
  type ListPropertiesQuery,
  type Property,
  type PropertyOption,
  type PropertyOptionGroup,
  type SetAvailableManyPropertiesDto,
  type SetOnlineManyPropertiesDto,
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

// SIMULATION des biens, pour les tests, qui n'ont ni base ni serveur. Ce dossier n'est importé que par
// `services/properties.api.ts` (jamais par un composant ou un hook). Les fonctions respectent la
// forme async et les erreurs des vraies (mêmes schémas de validation, mêmes `NotFound`).

// Le mock ne sert qu'aux tests : partout ailleurs (développement, production) les appels vont aux
// routes `/api/v1/property…`. Aucune variable d'environnement ne le choisit.
export const USE_PROPERTIES_MOCK = process.env.NODE_ENV === "test"

// Un délai réseau simulé, pour voir les squelettes et les états de chargement.
const LATENCY_MS = process.env.NODE_ENV === "test" ? 0 : 350

const NOT_FOUND = "Bien introuvable."
// Comme le service : un bien en ligne a toujours une photo (sa première est sa couverture).
const NO_PHOTO_TO_GO_ONLINE =
  "Ajoutez au moins une photo avant de mettre le bien en ligne."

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

// Comme le service le fait : un type ou une catégorie inconnus sont refusés (400), pas ignorés. Seulement
// avec les listes simulées : un test qui lit les vraies listes (`USE_PROPERTY_OPTIONS_MOCK` à faux) donne au
// mock des ids qu'il ne connaît pas, et il ne peut pas les juger.
function checkReferences({
  typeId,
  categoryId,
}: {
  typeId: string | null
  categoryId: string
}) {
  if (!USE_PROPERTY_OPTIONS_MOCK) return
  // Le type est facultatif : sans lui, rien à vérifier. La catégorie est obligatoire.
  if (typeId !== null && !PropertyOptionsMock.hasType(typeId)) {
    throw new BadRequest("Type de propriété introuvable.")
  }
  if (!PropertyOptionsMock.hasCategory(categoryId)) {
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

// Les colonnes de tri de la liste (`PROPERTY_SORT_FIELDS`) : de quoi comparer deux biens.
const COMPARATORS: Record<
  ListPropertiesQuery["orderBy"],
  (a: Property, b: Property) => number
> = {
  name: (a, b) => a.name.localeCompare(b.name),
  rentalPrice: (a, b) => a.rentalPrice - b.rentalPrice,
  salePrice: (a, b) => a.salePrice - b.salePrice,
  createdAt: (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  updatedAt: (a, b) => a.updatedAt.getTime() - b.updatedAt.getTime(),
}

// Chaque mot de la recherche se retrouve dans le nom, l'accroche ou l'adresse, sans tenir compte de la casse.
function matchesSearch(property: Property, terms: string[]) {
  const haystack =
    `${property.name} ${property.tagline} ${property.address ?? ""}`.toLowerCase()
  return terms.every((term) => haystack.includes(term))
}

// Pose `flags` sur les biens de `ids`, en une fois. `refusal` rend la raison d'un refus (le bien reste tel
// quel, il est en `fail`) ou null. Un id inconnu est en `fail` (« Bien introuvable. »). Les deux listes gardent
// l'ordre de la demande.
function applyFlags(
  ids: string[],
  flags: Partial<Pick<Property, "isAvailable" | "isOnline">>,
  refusal: (property: Property) => string | null
) {
  const success: string[] = []
  const fail: { id: string; reason: string }[] = []
  for (const id of ids) {
    const property = store.find((candidate) => candidate.id === id)
    const reason = property ? refusal(property) : NOT_FOUND
    if (reason) fail.push({ id, reason })
    else success.push(id)
  }
  const done = new Set(success)
  store = store.map((property) =>
    done.has(property.id)
      ? { ...property, ...flags, updatedAt: new Date() }
      : property
  )
  return { success, fail }
}

export const PropertiesMock = {
  // La liste, comme `GET /api/v1/properties` : filtres, recherche, tri (l'id départage les ex æquo) et page.
  async list(query: ListPropertiesDto = {}) {
    await wait()
    const params = unwrap(listPropertiesSchema.safeParse(query))
    const terms = params.search.toLowerCase().split(/\s+/).filter(Boolean)
    const direction = params.orderDirection === "asc" ? 1 : -1
    const comparator = COMPARATORS[params.orderBy]

    const matching = store
      .filter(
        (property) =>
          (params.typeId === undefined || property.typeId === params.typeId) &&
          (params.categoryId === undefined ||
            property.categoryId === params.categoryId) &&
          (params.commercialMode === undefined ||
            property.commercialMode === params.commercialMode) &&
          (params.isOnline === undefined ||
            property.isOnline === params.isOnline) &&
          (params.isAvailable === undefined ||
            property.isAvailable === params.isAvailable) &&
          matchesSearch(property, terms)
      )
      .sort((a, b) => direction * comparator(a, b) || a.id.localeCompare(b.id))

    const start = (params.page - 1) * params.pageSize
    const items = matching.slice(start, start + params.pageSize).map(copy)
    return toPaginated(items, matching.length, params)
  },

  // La liste de choix du formulaire d'une location / vente, comme `GET /api/v1/property-options` : les biens en
  // ligne, groupés par type de propriété (par nom de type, comme la route), chaque groupe dans l'ordre de création
  // des biens. Sans adresse de couverture.
  async options(): Promise<PropertyOptionGroup[]> {
    await wait()
    const { items: types } = await PropertyOptionsMock.listTypes({
      orderBy: "name",
      orderDirection: "asc",
      pageSize: MAX_PAGE_SIZE,
    })
    const online = store
      .filter((property) => property.isOnline)
      .sort(COMPARATORS.createdAt)
    const toOption = (property: Property): PropertyOption => ({
      id: property.id,
      name: property.name,
      commercialMode: property.commercialMode,
      rentalPrice: property.rentalPrice,
      salePrice: property.salePrice,
      isAvailable: property.isAvailable,
      coverUrl: null,
    })

    return [
      ...types.map((type) => ({
        type: { id: type.id, name: type.name },
        properties: online
          .filter((property) => property.typeId === type.id)
          .map(toOption),
      })),
      // Les biens sans type (facultatif) forment le dernier groupe, comme la route.
      {
        type: null,
        properties: online
          .filter((property) => property.typeId === null)
          .map(toOption),
      },
    ].filter((group) => group.properties.length > 0)
  },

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
    const current = store[index]
    // Un bien en ligne a toujours une photo : celles qu'on envoie, sinon celles qu'il a. Cette règle passe
    // avant la validation, comme dans le service.
    const photoCount = changes.photos
      ? changes.photos.length
      : current.photos.length
    if (changes.isOnline && !current.isOnline && photoCount === 0) {
      throw new Conflict(NO_PHOTO_TO_GO_ONLINE)
    }
    // Les règles qui lient plusieurs champs se vérifient sur le bien entier, modification faite.
    // `photos`, envoyé, est la liste entière voulue (comme avec l'API) ; absent, les photos ne bougent pas
    // et ne se valident pas : un bien resté sans photo reste modifiable (d'où l'espace réservé).
    const keepsPhotos = changes.photos === undefined
    const { photos, ...data } = validateCreate({
      ...toDto(current),
      ...changes,
      ...(keepsPhotos && current.photos.length === 0
        ? { photos: [{ id: "kept" }] }
        : {}),
    })
    checkReferences(data)
    const updated: Property = {
      ...current,
      ...data,
      photos: keepsPhotos ? current.photos : toPhotos(photos),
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

  // Plusieurs biens, bien par bien : `success` les ids supprimés, `fail` les autres (jamais d'exception pour
  // un id inconnu ou déjà supprimé). Les deux listes gardent l'ordre de la demande.
  async removeMany(dto: DeleteManyPropertiesDto) {
    await wait()
    const { ids } = unwrap(deleteManyPropertiesSchema.safeParse(dto))
    const existing = new Set(store.map((property) => property.id))
    store = store.filter((property) => !ids.includes(property.id))
    return {
      success: ids.filter((id) => existing.has(id)),
      fail: ids
        .filter((id) => !existing.has(id))
        .map((id) => ({ id, reason: NOT_FOUND })),
    }
  },

  // Rendre plusieurs biens disponibles ou indisponibles, bien par bien comme l'API : les ids inconnus sont en
  // `fail`, sans faire échouer les autres.
  async setAvailableMany(dto: SetAvailableManyPropertiesDto) {
    await wait()
    const { ids, isAvailable } = unwrap(
      setAvailableManyPropertiesSchema.safeParse(dto)
    )
    return applyFlags(ids, { isAvailable }, () => null)
  },

  // Mettre plusieurs biens en ligne ou les retirer. Un bien hors ligne sans photo ne se met pas en ligne
  // (comme le service) : il est en `fail` avec sa raison ; un bien déjà en ligne reste un succès.
  async setOnlineMany(dto: SetOnlineManyPropertiesDto) {
    await wait()
    const { ids, isOnline } = unwrap(
      setOnlineManyPropertiesSchema.safeParse(dto)
    )
    return applyFlags(ids, { isOnline }, (property) =>
      isOnline && !property.isOnline && property.photos.length === 0
        ? NO_PHOTO_TO_GO_ONLINE
        : null
    )
  },

  // Retire toutes les photos d'un bien, comme la feature `property-photos` le permet (un bien créé en a au
  // moins une) : pour essayer les règles d'un bien sans photo (il ne peut pas être mis en ligne).
  async clearPhotos(id: string) {
    await wait()
    const index = findIndexOrThrow(id)
    store = store.map((property, position) =>
      position === index ? { ...property, photos: [] } : property
    )
  },

  // Remet les données de départ (tests).
  reset() {
    store = seedProperties()
    nextIndex = store.length
  },
}
