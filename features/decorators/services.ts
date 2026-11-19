import type { z } from "zod"

import { creationDates } from "@/core/dates"
import { BadRequest, NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { MediasServicesImpl } from "@/features/medias/services"
import { ValidationError } from "@/lib/errors"
import { toMediaUrl } from "@/lib/media-url"

import {
  PUBLIC_DECORATORS_MAX,
  type Decorator,
  type DeleteManyDecoratorsResult,
  type PublicDecorator,
  type PublicDecoratorDetail,
  type UpdateDecoratorDto,
} from "./dto/schema"
import { decoratorsValidator } from "./dto/validator"
import type { DecoratorRow, DecoratorsSqlUpdate } from "./entities/repository"
import type { DecoratorsServices } from "./entities/services"
import { DecoratorsReadRepositoriesImpl as read } from "./repositories/read"
import { DecoratorsWriteRepositoriesImpl as write } from "./repositories/write"

const DECORATOR_NOT_FOUND = "Décorateur introuvable."
const NOT_AN_IMAGE = "La photo doit être une image."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// L'adresse de la photo est `/api/v1/media?key=` : stable, sans calcul, lisible sans compte pour la photo d'un
// décorateur (`isPublicPhoto`).
function decoratorFactory({ decorator, photoKey }: DecoratorRow): Decorator {
  return {
    id: decorator.id,
    firstName: decorator.firstName,
    lastName: decorator.lastName,
    phone: decorator.phone ?? "",
    email: decorator.email ?? "",
    experience: decorator.experience ?? "",
    averageCreationTime: decorator.averageCreationTime ?? "",
    decorationType: decorator.decorationType ?? "",
    photoId: photoKey ? decorator.photoId : null,
    photoUrl: photoKey ? toMediaUrl(photoKey) : null,
    createdAt: decorator.createdAt,
    updatedAt: decorator.updatedAt,
  }
}

// La projection publique d'un décorateur, pour le catalogue : de quoi dessiner sa carte (nom, style, photo), **rien de ce
// qui permet de le joindre**. Un style absent en base revient vide (`""`), comme dans `Decorator` : l'UI n'a pas de `null`
// à gérer ; la photo, elle, est `null` sans photo (ou si son média est supprimé).
function publicDecoratorFactory({
  decorator,
  photoKey,
}: DecoratorRow): PublicDecorator {
  return {
    id: decorator.id,
    firstName: decorator.firstName,
    lastName: decorator.lastName,
    decorationType: decorator.decorationType ?? "",
    photoUrl: photoKey ? toMediaUrl(photoKey) : null,
  }
}

// La fiche publique d'un décorateur, pour la fenêtre de `/decorators` : la projection publique et de quoi le joindre.
// Les textes absents reviennent vides, comme dans `Decorator`.
function publicDecoratorDetailFactory(
  row: DecoratorRow
): PublicDecoratorDetail {
  const { decorator } = row
  return {
    ...publicDecoratorFactory(row),
    phone: decorator.phone ?? "",
    email: decorator.email ?? "",
    experience: decorator.experience ?? "",
    averageCreationTime: decorator.averageCreationTime ?? "",
  }
}

// Les champs facultatifs : un texte vide (`""`) veut dire « pas de valeur » (null en base).
const OPTIONAL_TEXTS = [
  "phone",
  "email",
  "experience",
  "averageCreationTime",
  "decorationType",
] as const

// Les champs reçus, textes vides à null ; un champ absent n'est pas touché.
function updateFactory(dto: UpdateDecoratorDto): DecoratorsSqlUpdate {
  const data: DecoratorsSqlUpdate = { ...dto }
  for (const field of OPTIONAL_TEXTS) {
    const value = dto[field]
    if (value !== undefined) data[field] = value || null
  }
  return data
}

// Un id absent des décorateurs supprimés n'existe pas ou l'est déjà. Les deux listes gardent l'ordre de la
// demande.
function deleteManyResultFactory(
  ids: string[],
  deleted: Set<string>
): DeleteManyDecoratorsResult {
  return {
    success: ids.filter((id) => deleted.has(id)),
    fail: ids
      .filter((id) => !deleted.has(id))
      .map((id) => ({ id, reason: DECORATOR_NOT_FOUND })),
  }
}

async function loadDecorator(id: string) {
  const row = await read.findById(id)
  if (!row) throw new NotFound(DECORATOR_NOT_FOUND)
  return decoratorFactory(row)
}

// La photo doit être un média existant (NotFound sinon) et une image.
async function assertPhoto(photoId: string) {
  const media = await MediasServicesImpl.getById(photoId)
  if (!media.mimetype.startsWith("image/")) throw new BadRequest(NOT_AN_IMAGE)
}

// Le fichier de l'ancienne photo, puis sa ligne `medias`. La nouvelle photo est déjà posée : un échec ici
// (stockage injoignable, fichier déjà absent) ne doit pas faire échouer la mise à jour, il laisse seulement un
// fichier orphelin sur S3, sans effet pour l'utilisateur.
async function discardPhoto(mediaId: string) {
  try {
    const media = await MediasServicesImpl.getById(mediaId)
    await MediasServicesImpl.deleteWithFileByKey(media.key)
  } catch {
    // Voir le commentaire de la fonction : le nettoyage est au mieux.
  }
}

export const DecoratorsServicesImpl: DecoratorsServices = {
  // Publique, comme `collections` : aucune session ni permission (le catalogue est ouvert à tout visiteur). Une seule
  // lecture, bornée à `PUBLIC_DECORATORS_MAX` : rien à valider, le service ne reçoit aucun paramètre.
  async latest() {
    const rows = await read.findLatest(PUBLIC_DECORATORS_MAX)
    return rows.map(publicDecoratorFactory)
  },

  // Publique, comme `latest` : aucune session ni permission. La recherche et le tri passent par `findCatalogPage`, qui ne
  // cherche que dans le prénom, le nom et le type de décoration (jamais dans les coordonnées), et non par `findPage`, celle
  // du back-office.
  async catalogCollections(query = {}) {
    const params = unwrap(decoratorsValidator.validateCatalogList(query))
    const { rows, total } = await read.findCatalogPage(params)
    return toPaginated(rows.map(publicDecoratorFactory), total, params)
  },

  // Publique : aucune session, aucune permission. Un id qui n'est pas un UUID ne désigne aucun décorateur : NotFound sans
  // lecture (pas un 400), comme la fiche publique d'un bien. `findById` ne rend jamais un décorateur supprimé.
  async catalogDetail(id) {
    const valid = decoratorsValidator.validateCatalogId(id)
    if (!valid.success) throw new NotFound(DECORATOR_NOT_FOUND)
    const row = await read.findById(valid.data)
    if (!row) throw new NotFound(DECORATOR_NOT_FOUND)
    return publicDecoratorDetailFactory(row)
  },

  async collections(query = {}) {
    const params = unwrap(decoratorsValidator.validateList(query))
    const { rows, total } = await read.findPage(params)
    return toPaginated(rows.map(decoratorFactory), total, params)
  },

  async getById(id) {
    await AccountsServicesImpl.requirePermission("decorator:read")
    return loadDecorator(unwrap(decoratorsValidator.validateId(id)))
  },

  async create(dto) {
    await AccountsServicesImpl.requirePermission("decorator:create")
    const { photoId, createdAt, ...fields } = unwrap(
      decoratorsValidator.validateCreate(dto)
    )
    if (photoId) await assertPhoto(photoId)
    const row = await write.create({
      ...fields,
      ...updateFactory(fields),
      photoId,
      ...creationDates(createdAt),
    })
    return loadDecorator(row.id)
  },

  async update(id, dto) {
    await AccountsServicesImpl.requirePermission("decorator:update")
    const decoratorId = unwrap(decoratorsValidator.validateId(id))
    const data = unwrap(decoratorsValidator.validateUpdate(dto))
    const row = await write.update(decoratorId, updateFactory(data))
    if (!row) throw new NotFound(DECORATOR_NOT_FOUND)
    return loadDecorator(row.id)
  },

  async updatePhoto(id, dto) {
    await AccountsServicesImpl.requirePermission("decorator:update-photo")
    const decoratorId = unwrap(decoratorsValidator.validateId(id))
    const { photoId } = unwrap(decoratorsValidator.validateUpdatePhoto(dto))
    const current = await read.findById(decoratorId)
    if (!current) throw new NotFound(DECORATOR_NOT_FOUND)

    const previousPhotoId = current.decorator.photoId
    if (photoId === previousPhotoId) return decoratorFactory(current)
    if (photoId) await assertPhoto(photoId)
    if (!(await write.setPhoto(decoratorId, photoId))) {
      throw new NotFound(DECORATOR_NOT_FOUND)
    }
    if (previousPhotoId) await discardPhoto(previousPhotoId)
    return loadDecorator(decoratorId)
  },

  async delete(id) {
    await AccountsServicesImpl.requirePermission("decorator:delete")
    const decoratorId = unwrap(decoratorsValidator.validateId(id))
    if (!(await write.delete(decoratorId))) {
      throw new NotFound(DECORATOR_NOT_FOUND)
    }
  },

  async deleteMany(dto) {
    await AccountsServicesImpl.requirePermission("decorator:delete")
    const { ids } = unwrap(decoratorsValidator.validateDeleteMany(dto))
    const deleted = new Set(await write.deleteMany(ids))
    return deleteManyResultFactory(ids, deleted)
  },

  async isPublicPhoto(mediaId) {
    if (!mediaId.trim()) return false
    return read.isPhoto(mediaId)
  },
}
