import type { z } from "zod"

import { BadRequest, Conflict, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import { processedRows } from "@/core/processed-rows"
import type { PropertiesSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import type { PropertyPhoto } from "@/features/property-photos/dto/schema"
import { PropertyPhotosServicesImpl } from "@/features/property-photos/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { ForbiddenError, ValidationError } from "@/lib/errors"
import { docToMarkdown, markdownToDoc } from "@/lib/tiptap"

import {
  CATALOG_SIMILAR_LIMIT,
  hasRentalPrice,
  hasSalePrice,
  type CatalogProperty,
  type CatalogPropertyDetail,
  type CatalogPropertyPrices,
  type ListPropertiesQuery,
  type ManyPropertiesResult,
  type Property,
  type PropertyData,
  type PropertyDataDto,
  type PropertyOptionGroup,
} from "./dto/schema"
import { propertiesValidator } from "./dto/validator"
import type {
  CatalogPropertyDetailRow,
  CatalogPropertyRow,
  PropertiesSqlData,
  PropertyOptionRow,
} from "./entities/repository"
import type { PropertiesServices } from "./entities/services"
import { PropertiesReadRepositoriesImpl } from "./repositories/read"
import { PropertiesWriteRepositoriesImpl } from "./repositories/write"

const PROPERTY_NOT_FOUND = "Bien introuvable."
const TYPE_NOT_FOUND = "Type de propriété introuvable."
const CATEGORY_NOT_FOUND = "Catégorie de bien introuvable."
const NO_PHOTO_TO_GO_ONLINE =
  "Ajoutez au moins une photo avant de mettre le bien en ligne."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function propertyFactory(
  row: PropertiesSqlInfer,
  photos: PropertyPhoto[]
): Property {
  return {
    id: row.id,
    name: row.name,
    typeId: row.typeId,
    categoryId: row.categoryId,
    tagline: row.tagline,
    description: docToMarkdown(row.description),
    isFurnished: row.isFurnished,
    chestType: row.chestType,
    chestCapacity: row.chestCapacity,
    address: row.address,
    mapView: row.mapView ?? null,
    commercialMode: row.commercialMode,
    rentalPrice: row.rentalPrice,
    salePrice: row.salePrice,
    isOnline: row.isOnline,
    isAvailable: row.isAvailable,
    photos,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

// Le bien tel que la base le tient, rendu à la forme que le schéma de données attend : c'est sur elle
// que la modification partielle s'applique avant d'être revérifiée. Une capacité à 0 (pas de coffre)
// est un champ vide pour le schéma, comme dans le formulaire.
function dataFactory(row: PropertiesSqlInfer): PropertyDataDto {
  return {
    name: row.name,
    typeId: row.typeId,
    categoryId: row.categoryId,
    tagline: row.tagline,
    description: docToMarkdown(row.description),
    isFurnished: row.isFurnished,
    chestType: row.chestType,
    chestCapacity: row.chestCapacity || null,
    address: row.address,
    mapView: row.mapView,
    commercialMode: row.commercialMode,
    rentalPrice: row.rentalPrice,
    salePrice: row.salePrice,
    isOnline: row.isOnline,
    isAvailable: row.isAvailable,
  }
}

// Les données validées, telles que la base les écrit. Les photos n'en font pas partie : elles sont
// à la feature `property-photos` (la première est la couverture).
function rowFactory(data: PropertyData): PropertiesSqlData {
  return {
    name: data.name,
    typeId: data.typeId,
    categoryId: data.categoryId,
    tagline: data.tagline,
    description: markdownToDoc(data.description),
    isFurnished: data.isFurnished,
    chestType: data.chestType,
    chestCapacity: data.chestCapacity,
    address: data.address,
    mapView: data.mapView,
    commercialMode: data.commercialMode,
    rentalPrice: data.rentalPrice,
    salePrice: data.salePrice,
    isOnline: data.isOnline,
    isAvailable: data.isAvailable,
  }
}

// Un id absent des biens traités n'existe pas ou est supprimé ; une règle (un bien sans photo ne se met pas
// en ligne) ajoute sa propre raison dans `reasons`. Les deux listes gardent l'ordre de la demande.
function manyResultFactory(
  ids: string[],
  processed: Set<string>,
  reasons: Map<string, string> = new Map()
): ManyPropertiesResult {
  return {
    success: ids.filter((id) => processed.has(id)),
    fail: ids
      .filter((id) => !processed.has(id))
      .map((id) => ({ id, reason: reasons.get(id) ?? PROPERTY_NOT_FOUND })),
  }
}

// Un type ou une catégorie inconnus dans le corps d'une requête sont une erreur de saisie (400), pas
// une ressource introuvable (404). Passer par les services de ces features demande aussi
// `property-type:read` et `property-category:read`.
async function assertReference(check: () => Promise<unknown>, message: string) {
  try {
    await check()
  } catch (error) {
    if (error instanceof NotFound) throw new BadRequest(message)
    throw error
  }
}

// Le type est facultatif : sans type (`null`), il n'y a rien à vérifier. La catégorie, elle, est obligatoire. Ce qui n'a pas
// changé depuis le bien enregistré (`except`) n'est pas revérifié.
async function assertReferences(
  { typeId, categoryId }: { typeId: string | null; categoryId: string },
  except?: { typeId: string | null; categoryId: string }
) {
  if (typeId !== null && typeId !== except?.typeId) {
    await assertReference(
      () => PropertyTypesServicesImpl.getById(typeId),
      TYPE_NOT_FOUND
    )
  }
  if (categoryId !== except?.categoryId) {
    await assertReference(
      () => PropertyCategoriesServicesImpl.getById(categoryId),
      CATEGORY_NOT_FOUND
    )
  }
}

// Les biens de la liste de choix, groupés par type de propriété. Le repository les rend rangés (types par nom, biens par
// date de création, les biens **sans type** en dernier) : un groupe s'ouvre au premier bien de son type et la liste garde
// cet ordre. Les biens sans type forment un dernier groupe, `type: null`.
function optionGroupsFactory(
  rows: PropertyOptionRow[],
  coverUrls: Record<string, string>
): PropertyOptionGroup[] {
  const groups = new Map<string | null, PropertyOptionGroup>()
  for (const row of rows) {
    if (!groups.has(row.typeId)) {
      groups.set(row.typeId, {
        type:
          row.typeId === null
            ? null
            : { id: row.typeId, name: row.typeName ?? "" },
        properties: [],
      })
    }
    groups.get(row.typeId)!.properties.push({
      id: row.id,
      name: row.name,
      commercialMode: row.commercialMode,
      rentalPrice: row.rentalPrice,
      salePrice: row.salePrice,
      isAvailable: row.isAvailable,
      coverUrl: coverUrls[row.id] ?? null,
    })
  }
  return [...groups.values()]
}

// La projection publique d'un bien du catalogue : rien de l'état interne du bien ne sort de la route ouverte à tout
// visiteur (même forme que la carte de la Galerie).
function catalogPropertyFactory(
  row: CatalogPropertyRow,
  coverUrls: Record<string, string>
): CatalogProperty {
  return {
    id: row.id,
    name: row.name,
    status: row.isAvailable ? "available" : "unavailable",
    coverUrl: coverUrls[row.id] ?? null,
  }
}

// Les prix publics d'un bien : seuls ceux que son mode comprend (le 0 « non concerné » de la base n'est pas exposé).
function catalogPricesFactory(
  row: CatalogPropertyDetailRow
): CatalogPropertyPrices {
  return {
    rental:
      hasRentalPrice(row.commercialMode) && row.rentalPrice > 0
        ? row.rentalPrice
        : null,
    sale:
      hasSalePrice(row.commercialMode) && row.salePrice > 0
        ? row.salePrice
        : null,
  }
}

// La projection publique de la fiche d'un bien : rien de l'état interne ne sort de la route ouverte à tout visiteur. Une
// description vide est `null` (la page n'a pas de section Description) ; `mapView` décide de la section Localisation.
function catalogPropertyDetailFactory(
  row: CatalogPropertyDetailRow,
  photos: PropertyPhoto[]
): CatalogPropertyDetail {
  return {
    id: row.id,
    name: row.name,
    tagline: row.tagline,
    address: row.address?.trim() || null,
    description: docToMarkdown(row.description).trim() || null,
    status: row.isAvailable ? "available" : "unavailable",
    typeName: row.typeName,
    categoryName: row.categoryName,
    photos: photos.flatMap((photo) =>
      photo.url ? [{ id: photo.id, url: photo.url }] : []
    ),
    mapView: row.mapView ?? null,
    prices: catalogPricesFactory(row),
    // La capacité n'a de sens qu'avec un coffre : le 0 enregistré sans coffre ou « sur demande » n'est pas exposé.
    storage: {
      type: row.chestType,
      capacity:
        row.chestType === "chest" && row.chestCapacity > 0
          ? row.chestCapacity
          : null,
    },
    isFurnished: row.isFurnished,
  }
}

// Une page de biens, avec leurs photos (lues pour toute la page en une seule fois).
async function collectionPage(params: ListPropertiesQuery) {
  const { rows, total } = await PropertiesReadRepositoriesImpl.findPage(params)
  const photos = await PropertyPhotosServicesImpl.listMany(
    rows.map((row) => row.id)
  )
  return toPaginated(
    rows.map((row) => propertyFactory(row, photos[row.id] ?? [])),
    total,
    params
  )
}

// ---- Journal d'audit (`decisions/historique-des-actions.md`) ------------------------------------------------------------------

// Préparer une ligne du journal (lire des noms, comparer) ne fait jamais échouer l'action : elle est déjà écrite. Une panne est consignée.
async function journal(prepare: () => Promise<void>) {
  try {
    await prepare()
  } catch (error) {
    console.error("[audit] Action non journalisée (préparation).", error)
  }
}

// Les noms des types et des catégories des biens, pour figer `{ id, label }` : le journal reste lisible après un renommage. Un nom
// introuvable laisse l'identifiant tenir lieu de libellé.
type AuditLabels = {
  types: Map<string, string>
  categories: Map<string, string>
}

async function auditLabels(
  rows: Pick<PropertiesSqlInfer, "typeId" | "categoryId">[]
): Promise<AuditLabels> {
  const typeIds = [
    ...new Set(rows.flatMap((row) => (row.typeId ? [row.typeId] : []))),
  ]
  const categoryIds = [...new Set(rows.map((row) => row.categoryId))]
  const found = await PropertiesReadRepositoriesImpl.findReferenceNames(
    typeIds,
    categoryIds
  )
  return {
    types: new Map(found.types.map(({ id, name }) => [id, name])),
    categories: new Map(found.categories.map(({ id, name }) => [id, name])),
  }
}

const referenceOf = (id: string | null, names: Map<string, string>) =>
  id ? { id, label: names.get(id) ?? id } : null

// Le bien tel que le journal le lit : les champs du catalogue (`AUDIT_FIELDS.property`). Ce qui n'a pas de sens n'y est pas : le prix
// d'un mode que le bien n'offre pas (remis à 0 par le service) et une capacité de coffre à 0 sont « rien », pas un prix ni une capacité
// — sans quoi une création afficherait « prix de vente : 0 » sur une location. La description est son Markdown canonique, celui que
// `docToMarkdown(markdownToDoc(…))` rend : l'avant et l'après se comparent à égalité.
function auditSourceFactory(
  row: PropertiesSqlInfer,
  labels: AuditLabels,
  photos: PropertyPhoto[]
): Record<string, unknown> {
  return {
    name: row.name,
    typeId: referenceOf(row.typeId, labels.types),
    categoryId: referenceOf(row.categoryId, labels.categories),
    tagline: row.tagline,
    description: docToMarkdown(row.description),
    address: row.address,
    mapView: row.mapView,
    commercialMode: row.commercialMode,
    rentalPrice: hasRentalPrice(row.commercialMode) ? row.rentalPrice : null,
    salePrice: hasSalePrice(row.commercialMode) ? row.salePrice : null,
    isFurnished: row.isFurnished,
    chestType: row.chestType,
    chestCapacity: row.chestCapacity || null,
    isOnline: row.isOnline,
    isAvailable: row.isAvailable,
    photos: photos.map(({ id, name }) => ({ id, name })),
  }
}

// L'événement du journal pour un bien : son nom figé et son adresse, que la recherche retrouve. Un bien renommé garde aussi son ancien
// nom parmi les termes de recherche : chercher l'ancien nom retrouve la modification.
function auditEventFactory(
  authorId: string | null,
  action: "property.created" | "property.updated" | "property.deleted",
  property: Pick<PropertiesSqlInfer, "id" | "name" | "address">,
  data: NonNullable<RecordAuditDto["data"]>,
  formerName?: string
): RecordAuditDto {
  return {
    authorId,
    action,
    targetId: property.id,
    targetLabel: property.name,
    searchTerms: [
      property.address,
      formerName !== property.name ? formerName : undefined,
    ].filter((term): term is string => Boolean(term)),
    data,
  }
}

// Une action groupée qui pose un seul interrupteur (`isAvailable` ou `isOnline`) : une ligne par bien dont il change. Poser l'état
// qu'un bien a déjà n'est pas un échec, mais n'est pas non plus une modification : pas de ligne.
async function recordFlagChanges(
  authorId: string | null,
  ids: string[],
  before: PropertiesSqlInfer[],
  processed: Set<string>,
  flag: "isAvailable" | "isOnline",
  value: boolean
) {
  await journal(async () => {
    const events = processedRows(ids, before, processed).flatMap((row) => {
      const changes = AuditServicesImpl.changes(
        "property",
        { [flag]: row[flag] },
        { [flag]: value }
      )
      return changes.length > 0
        ? [auditEventFactory(authorId, "property.updated", row, { changes })]
        : []
    })
    await AuditServicesImpl.recordMany(events)
  })
}

// Les biens qui viennent d'être supprimés, chacun avec son instantané : les photos restent liées au bien supprimé, elles se lisent encore
// (sans permission : l'appelant vient de contrôler `property:delete`).
async function recordDeletions(
  authorId: string | null,
  rows: PropertiesSqlInfer[]
) {
  await journal(async () => {
    if (rows.length === 0) return
    const [labels, photoLists] = await Promise.all([
      auditLabels(rows),
      Promise.all(
        rows.map((row) => PropertyPhotosServicesImpl.uncheckedList(row.id))
      ),
    ])
    await AuditServicesImpl.recordMany(
      rows.map((row, index) =>
        auditEventFactory(authorId, "property.deleted", row, {
          snapshot: AuditServicesImpl.values(
            "property",
            auditSourceFactory(row, labels, photoLists[index])
          ),
        })
      )
    )
  })
}

// Poser seulement la disponibilité d'un bien demande l'action `update-availability` de la ressource `property` **ou**
// de la ressource `available-properties` (la page « Biens disponibles ») ; `property:update`, qui change tout du bien,
// y suffit aussi. Le refus rendu nomme `property:update-availability`.
const AVAILABILITY_PERMISSIONS = [
  "property:update-availability",
  "available-properties:update-availability",
  "property:update",
] as const

async function requireAvailabilityPermission() {
  let refusal: ForbiddenError | undefined
  for (const permission of AVAILABILITY_PERMISSIONS) {
    try {
      return await AccountsServicesImpl.requirePermission(permission)
    } catch (error) {
      if (!(error instanceof ForbiddenError)) throw error
      refusal ??= error
    }
  }
  throw refusal
}

// Une modification qui ne touche que `isAvailable` (l'interrupteur « Disponible » de la liste).
const isAvailabilityOnly = (dto: unknown) =>
  typeof dto === "object" &&
  dto !== null &&
  Object.keys(dto).length === 1 &&
  "isAvailable" in dto

export const PropertiesServicesImpl: PropertiesServices = {
  async getById(id) {
    await AccountsServicesImpl.requirePermission("property:read")
    const propertyId = unwrap(propertiesValidator.validateId(id))
    const row = await PropertiesReadRepositoriesImpl.findById(propertyId)
    if (!row) throw new NotFound(PROPERTY_NOT_FOUND)
    return propertyFactory(row, await PropertyPhotosServicesImpl.list(row.id))
  },

  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("property:read")
    return collectionPage(unwrap(propertiesValidator.validateList(query)))
  },

  async options() {
    await AccountsServicesImpl.requirePermission("property:read")
    const rows = await PropertiesReadRepositoriesImpl.findOnlineOptions()
    const coverUrls = await PropertyPhotosServicesImpl.coverUrls(
      rows.map((row) => row.id)
    )
    return optionGroupsFactory(rows, coverUrls)
  },

  // La liste de la page « Biens disponibles », qui gère la disponibilité des biens : **tous** les biens, quel
  // que soit leur état de disponibilité ou leur mise en ligne. Une autre permission que la liste complète
  // (`available-properties:read`). `isAvailable` reste un filtre facultatif (la page propose « Disponible » /
  // « Indisponible ») ; `isOnline` est ignoré : cette page ne s'en occupe pas.
  async availableCollections(query = {}) {
    await AccountsServicesImpl.requirePermission("available-properties:read")
    return collectionPage({
      ...unwrap(propertiesValidator.validateList(query)),
      isOnline: undefined,
    })
  },

  // Publique : aucune session, aucune permission. Les couvertures se lisent sans contrôle de droits
  // (`uncheckedCoverUrls`, comme la Galerie et les biens d'exception) : ces biens sont en ligne, leurs photos sont
  // déjà servies sans compte par `GET /api/v1/media`.
  async catalogCollections(query = {}) {
    const params = unwrap(propertiesValidator.validateCatalogList(query))
    const { rows, total, availableTotal } =
      await PropertiesReadRepositoriesImpl.findCatalogPage(params)
    const coverUrls = await PropertyPhotosServicesImpl.uncheckedCoverUrls(
      rows.map((row) => row.id)
    )
    return {
      ...toPaginated(
        rows.map((row) => catalogPropertyFactory(row, coverUrls)),
        total,
        params
      ),
      availableTotal,
    }
  },

  // Publique : aucune session, aucune permission. Un id qui n'est pas un UUID ne désigne aucun bien : NotFound sans
  // lecture (pas un 400 : l'adresse d'une fiche inexistante est une page introuvable). Le repository applique la règle
  // « bien catalogué » ; les photos se lisent ensuite sans contrôle de droits (`uncheckedList`), le bien étant en ligne.
  async catalogDetail(id) {
    const valid = propertiesValidator.validateCatalogId(id)
    if (!valid.success) throw new NotFound(PROPERTY_NOT_FOUND)
    const row = await PropertiesReadRepositoriesImpl.findCatalogDetail(
      valid.data
    )
    if (!row) throw new NotFound(PROPERTY_NOT_FOUND)
    const photos = await PropertyPhotosServicesImpl.uncheckedList(row.id)
    return catalogPropertyDetailFactory(row, photos)
  },

  // Publique. Le bien lui-même doit être catalogué (sinon la même `NotFound` que sa fiche : l'adresse d'une fiche
  // introuvable n'a pas de similaires). Le repository applique le critère (catégorie ou type), exclut le bien et rend 5 biens
  // au plus ; les couvertures se lisent ensuite sans contrôle de droits, comme pour le catalogue.
  async catalogSimilar(id) {
    const valid = propertiesValidator.validateCatalogId(id)
    if (!valid.success) throw new NotFound(PROPERTY_NOT_FOUND)
    const reference = await PropertiesReadRepositoriesImpl.findCatalogReference(
      valid.data
    )
    if (!reference) throw new NotFound(PROPERTY_NOT_FOUND)

    const rows = await PropertiesReadRepositoriesImpl.findCatalogSimilar(
      reference,
      CATALOG_SIMILAR_LIMIT
    )
    if (rows.length === 0) return []
    const coverUrls = await PropertyPhotosServicesImpl.uncheckedCoverUrls(
      rows.map((row) => row.id)
    )
    return rows.map((row) => catalogPropertyFactory(row, coverUrls))
  },

  async create(dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("property:create")
    const { photos, ...data } = unwrap(propertiesValidator.validateCreate(dto))
    await assertReferences(data)

    const created = await PropertiesWriteRepositoriesImpl.create(
      rowFactory(data)
    )
    let attached: PropertyPhoto[]
    try {
      // Les photos sont de la feature `property-photos` (ses règles, ses droits) ; la première est la couverture.
      attached = await PropertyPhotosServicesImpl.attach(created.id, {
        mediaIds: photos.map((photo) => photo.id),
      })
    } catch (error) {
      // Pas de bien sans ses photos : le bien créé n'est pas gardé.
      await PropertiesWriteRepositoriesImpl.delete(created.id)
      throw error
    }
    // Le journal, une fois le bien complet (hors du `try` : une panne du journal ne défait jamais la création).
    await journal(async () => {
      const labels = await auditLabels([created])
      await AuditServicesImpl.record(
        auditEventFactory(currentUser.employeeId, "property.created", created, {
          input: AuditServicesImpl.values(
            "property",
            auditSourceFactory(created, labels, attached)
          ),
        })
      )
    })
    return propertyFactory(created, attached)
  },

  async update(id, dto) {
    const currentUser = isAvailabilityOnly(dto)
      ? await requireAvailabilityPermission()
      : await AccountsServicesImpl.requirePermission("property:update")
    const propertyId = unwrap(propertiesValidator.validateId(id))
    const { photos: photoInputs, ...changes } = unwrap(
      propertiesValidator.validateUpdate(dto)
    )
    const current = await PropertiesReadRepositoriesImpl.findById(propertyId)
    if (!current) throw new NotFound(PROPERTY_NOT_FOUND)

    // Les règles qui lient plusieurs champs se vérifient sur le bien entier, modification faite
    // (changer de mode remet l'autre prix à 0, par exemple).
    const data = unwrap(
      propertiesValidator.validateData({ ...dataFactory(current), ...changes })
    )
    await assertReferences(data, current)
    // Un bien en ligne a toujours une photo (sa première est sa couverture) : celles qu'on envoie, sinon
    // celles qu'il a.
    const currentPhotos = await PropertyPhotosServicesImpl.list(propertyId)
    const photoCount = photoInputs ? photoInputs.length : currentPhotos.length
    if (data.isOnline && !current.isOnline && photoCount === 0) {
      throw new Conflict(NO_PHOTO_TO_GO_ONLINE)
    }

    // Les photos d'abord : c'est ce qui peut refuser (média inconnu), et un nouvel essai après un échec du
    // reste est sans effet sur elles (la même liste redonne la même liste). Une feature à part, ses règles
    // et ses droits (`property:update`).
    const photos = photoInputs
      ? await PropertyPhotosServicesImpl.replace(propertyId, {
          mediaIds: photoInputs.map((photo) => photo.id),
        })
      : currentPhotos

    // La description est un document TipTap en base, l'app n'en lit et n'en écrit que le texte : une modification qui
    // n'y touche pas ne la réécrit pas, sinon la mise en forme d'une description reprise de la V1 se perdrait.
    const { description, ...fields } = rowFactory(data)
    const row = await PropertiesWriteRepositoriesImpl.update(
      propertyId,
      changes.description === undefined ? fields : { ...fields, description }
    )
    if (!row) throw new NotFound(PROPERTY_NOT_FOUND)
    // Le journal compare le bien lu avant (`current`, `currentPhotos`) à celui qui vient d'être écrit ; rien n'est écrit s'il n'a pas changé.
    await journal(async () => {
      const labels = await auditLabels([current, row])
      const changes = AuditServicesImpl.changes(
        "property",
        auditSourceFactory(current, labels, currentPhotos),
        auditSourceFactory(row, labels, photos)
      )
      if (changes.length === 0) return
      await AuditServicesImpl.record(
        auditEventFactory(
          currentUser.employeeId,
          "property.updated",
          row,
          { changes },
          current.name
        )
      )
    })
    return propertyFactory(row, photos)
  },

  async delete(id) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("property:delete")
    const propertyId = unwrap(propertiesValidator.validateId(id))
    // L'avant : le journal garde l'instantané du bien supprimé (de quoi le restaurer et le reconnaître).
    const before = await PropertiesReadRepositoriesImpl.findById(propertyId)
    if (!before) throw new NotFound(PROPERTY_NOT_FOUND)
    if (!(await PropertiesWriteRepositoriesImpl.delete(propertyId))) {
      throw new NotFound(PROPERTY_NOT_FOUND)
    }
    await recordDeletions(currentUser.employeeId, [before])
  },

  async deleteMany(dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("property:delete")
    const { ids } = unwrap(propertiesValidator.validateDeleteMany(dto))
    const before = await PropertiesReadRepositoriesImpl.findByIds(ids)
    const deleted = new Set(
      await PropertiesWriteRepositoriesImpl.deleteMany(ids)
    )
    // Une ligne par bien réellement supprimé ; elles partagent un lot (`recordMany`).
    await recordDeletions(
      currentUser.employeeId,
      processedRows(ids, before, deleted)
    )
    return manyResultFactory(ids, deleted)
  },

  async setAvailableMany(dto) {
    const currentUser = await requireAvailabilityPermission()
    const { ids, isAvailable } = unwrap(
      propertiesValidator.validateSetAvailableMany(dto)
    )
    const before = await PropertiesReadRepositoriesImpl.findByIds(ids)
    const updated = new Set(
      await PropertiesWriteRepositoriesImpl.updateManyFlags(ids, {
        isAvailable,
      })
    )
    await recordFlagChanges(
      currentUser.employeeId,
      ids,
      before,
      updated,
      "isAvailable",
      isAvailable
    )
    return manyResultFactory(ids, updated)
  },

  async setOnlineMany(dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("property:update")
    const { ids, isOnline } = unwrap(
      propertiesValidator.validateSetOnlineMany(dto)
    )
    const before = await PropertiesReadRepositoriesImpl.findByIds(ids)
    if (!isOnline) {
      const updated = new Set(
        await PropertiesWriteRepositoriesImpl.updateManyFlags(ids, {
          isOnline: false,
        })
      )
      await recordFlagChanges(
        currentUser.employeeId,
        ids,
        before,
        updated,
        "isOnline",
        false
      )
      return manyResultFactory(ids, updated)
    }

    // Un bien en ligne a toujours une photo (sa première est sa couverture) : un bien hors ligne sans photo
    // est refusé, les autres passent. Un bien déjà en ligne reste un succès, photo ou non (rien ne change).
    const photos = await PropertyPhotosServicesImpl.listMany(ids)
    const withoutPhoto = ids.filter((id) => (photos[id]?.length ?? 0) === 0)
    const existing = new Map(
      (withoutPhoto.length > 0
        ? await PropertiesReadRepositoriesImpl.findByIds(withoutPhoto)
        : []
      ).map((row) => [row.id, row])
    )
    const refused = new Set(
      withoutPhoto.filter((id) => existing.get(id)?.isOnline === false)
    )
    const updated = new Set(
      await PropertiesWriteRepositoriesImpl.updateManyFlags(
        ids.filter((id) => !refused.has(id)),
        { isOnline: true }
      )
    )
    await recordFlagChanges(
      currentUser.employeeId,
      ids,
      before,
      updated,
      "isOnline",
      true
    )
    return manyResultFactory(
      ids,
      updated,
      new Map([...refused].map((id) => [id, NO_PHOTO_TO_GO_ONLINE]))
    )
  },
}
