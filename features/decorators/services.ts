import type { z } from "zod"

import { creationDates } from "@/core/dates"
import {
  BadGateway,
  BadRequest,
  Conflict,
  NotFound,
} from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import { S3_STORAGE_PREFIXES } from "@/core/storage"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { DELETE_MANY_MEDIAS_MAX } from "@/features/medias/dto/schema"
import { MediasServicesImpl } from "@/features/medias/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { auditCreatedAt } from "@/lib/audit-created-at"
import { auditSafely } from "@/lib/audit-safely"
import { ValidationError } from "@/lib/errors"
import { toFullName } from "@/lib/full-name"
import { toMediaUrl } from "@/lib/media-url"

import {
  DECORATOR_WORK_MAX_SIZE,
  PUBLIC_DECORATORS_MAX,
  type Decorator,
  type DecoratorWork,
  type DeleteManyDecoratorsResult,
  type PublicDecorator,
  type PublicDecoratorDetail,
  type UpdateDecoratorDto,
} from "./dto/schema"
import { decoratorsValidator } from "./dto/validator"
import type {
  DecoratorRow,
  DecoratorsSqlUpdate,
  DecoratorWorkRow,
} from "./entities/repository"
import type { DecoratorsServices } from "./entities/services"
import { DecoratorsReadRepositoriesImpl as read } from "./repositories/read"
import { DecoratorsWriteRepositoriesImpl as write } from "./repositories/write"

const DECORATOR_NOT_FOUND = "Décorateur introuvable."
const NOT_AN_IMAGE = "La photo doit être une image."
const WORK_REFUSED = "Ce fichier ne peut pas être une réalisation."
const WORK_TOO_LARGE = `Une réalisation pèse ${DECORATOR_WORK_MAX_SIZE / (1024 * 1024)} Mo au plus.`
const WORK_TAKEN = "Cette image est déjà la réalisation d'un autre décorateur."
const WORKS_NOT_ERASED =
  "Certaines images n'ont pas pu être effacées : réessayez."
// Un décorateur dont une réalisation reste dans le stockage n'est pas supprimé.
const DECORATOR_NOT_DELETED =
  "Ses réalisations n'ont pas pu être effacées : réessayez."

// Le dossier des réalisations. Seul un fichier qui y a été envoyé peut en devenir une : retirer une réalisation
// **détruit** son fichier, on ne doit donc pas pouvoir y rattacher le document d'un client ou la photo d'un bien.
const WORKS_KEY_PREFIX = `${S3_STORAGE_PREFIXES.decoratorWorks}/`

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// L'adresse de la photo est `/api/v1/media?key=` : stable, sans calcul, lisible sans compte pour la photo d'un
// décorateur (`isPublicPhoto`).
function decoratorFactory({
  decorator,
  photoKey,
  worksCount,
}: DecoratorRow): Decorator {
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
    worksCount,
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

// La fiche publique d'un décorateur, pour la fenêtre de `/decorators` : la projection publique, de quoi le joindre et ses
// réalisations (id et adresse seulement). Les textes absents reviennent vides, comme dans `Decorator`.
function publicDecoratorDetailFactory(
  row: DecoratorRow,
  works: DecoratorWorkRow[]
): PublicDecoratorDetail {
  const { decorator } = row
  return {
    ...publicDecoratorFactory(row),
    works: worksFactory(works).map(({ id, url }) => ({ id, url })),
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
// `blocked` : les décorateurs gardés parce qu'une réalisation n'a pas pu être effacée ; les autres refus sont des
// décorateurs inconnus ou déjà supprimés.
function deleteManyResultFactory(
  ids: string[],
  deleted: Set<string>,
  blocked: Set<string>
): DeleteManyDecoratorsResult {
  return {
    success: ids.filter((id) => deleted.has(id)),
    fail: ids
      .filter((id) => !deleted.has(id))
      .map((id) => ({
        id,
        reason: blocked.has(id) ? DECORATOR_NOT_DELETED : DECORATOR_NOT_FOUND,
      })),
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

// Les réalisations qui se voient (un média supprimé ailleurs n'est plus montré), aux rangs 1..n.
function worksFactory(rows: DecoratorWorkRow[]): DecoratorWork[] {
  return rows
    .filter((row) => !row.deleted)
    .map((row, index) => ({
      id: row.mediaId,
      name: row.name,
      position: index + 1,
      url: toMediaUrl(row.key),
    }))
}

// Une image ajoutée aux réalisations : un média existant (NotFound sinon), envoyé dans leur dossier, qui est une
// image et ne pèse pas trop (la limite de l'écran n'oblige pas le serveur).
async function assertWork(mediaId: string) {
  const media = await MediasServicesImpl.getById(mediaId)
  if (
    !media.key.startsWith(WORKS_KEY_PREFIX) ||
    !media.mimetype.startsWith("image/")
  ) {
    throw new BadRequest(WORK_REFUSED)
  }
  if (media.size > DECORATOR_WORK_MAX_SIZE) {
    throw new BadRequest(WORK_TOO_LARGE)
  }
}

// Les lignes `medias` des fichiers effacés, par lots (une suppression multiple de décorateurs en compte des
// milliers). Au mieux : le fichier n'existe plus, une ligne restée là ne fait pas échouer l'effacement.
async function deleteWorkMedias(keys: string[]) {
  for (let start = 0; start < keys.length; start += DELETE_MANY_MEDIAS_MAX) {
    try {
      await MediasServicesImpl.deleteManyByKeys({
        keys: keys.slice(start, start + DELETE_MANY_MEDIAS_MAX),
      })
    } catch (error) {
      console.error("decorator works: medias rows not deleted", error)
    }
  }
}

// Efface définitivement des réalisations : **le fichier d'abord**, puis la ligne de liaison et celle du média. Un
// fichier que le stockage garde conserve ses lignes (l'action se rejoue ; retirer un fichier déjà absent réussit).
// Rend les réalisations qui n'ont pas pu être effacées.
async function discardWorks(rows: DecoratorWorkRow[]) {
  if (rows.length === 0) return []
  const { success } = await StorageServicesImpl.removeMany(
    rows.map((row) => row.key)
  )
  const removed = new Set(success)
  const erased = rows.filter((row) => removed.has(row.key))
  if (erased.length > 0) {
    await write.deleteWorks(erased.map((row) => row.mediaId))
    await deleteWorkMedias(
      erased.filter((row) => !row.deleted).map((row) => row.key)
    )
  }
  return rows.filter((row) => !removed.has(row.key))
}

// ---- Journal d'audit des décorateurs (`decisions/historique-des-actions.md`, catégorie « agence ») --------------------------------

type AuditDecorator = Pick<
  DecoratorRow["decorator"],
  | "firstName"
  | "lastName"
  | "phone"
  | "email"
  | "experience"
  | "averageCreationTime"
  | "decorationType"
>

// Les champs de texte d'un décorateur tels que le journal les compare (la photo a son propre champ, et sa propre action).
const auditTextSource = (decorator: AuditDecorator) => ({
  firstName: decorator.firstName,
  lastName: decorator.lastName,
  phone: decorator.phone,
  email: decorator.email,
  experience: decorator.experience,
  averageCreationTime: decorator.averageCreationTime,
  decorationType: decorator.decorationType,
})

// La photo, une liste d'un fichier : l'id du média et son nom (données brutes, jamais le contenu) ; l'identifiant tient lieu de nom
// quand le média ne se lit plus. Lue **avant** que le fichier d'une ancienne photo soit retiré.
async function auditPhotoItems(photoId: string | null) {
  if (!photoId) return []
  try {
    return [
      {
        id: photoId,
        name: (await MediasServicesImpl.getById(photoId)).originalName,
      },
    ]
  } catch {
    return [{ id: photoId, name: photoId }]
  }
}

async function auditSourceFactory(
  decorator: AuditDecorator & { photoId: string | null }
) {
  return {
    ...auditTextSource(decorator),
    photoId: await auditPhotoItems(decorator.photoId),
  }
}

// L'événement du journal d'un décorateur : « Prénom Nom » figé, son téléphone (et son ancien nom, en cas de renommage) cherchables.
function decoratorEventFactory(
  authorId: string | null,
  action: "decorator.created" | "decorator.updated" | "decorator.deleted",
  decorator: Pick<
    DecoratorRow["decorator"],
    "id" | "firstName" | "lastName" | "phone"
  >,
  data: NonNullable<RecordAuditDto["data"]>,
  formerName?: string
): RecordAuditDto {
  const label = toFullName(decorator)
  return {
    authorId,
    action,
    targetId: decorator.id,
    targetLabel: label,
    searchTerms: [
      decorator.phone,
      formerName !== label ? formerName : undefined,
    ].filter((term): term is string => Boolean(term)),
    data,
  }
}

// L'auteur : la fiche de l'employé qui agit (`null` pour un compte sans fiche).
const authorOf = (user: { employeeId?: string | null }) =>
  user.employeeId ?? null

// Le champ « Réalisations » d'un décorateur, de `before` à `after` : `null` si rien n'est entré ni sorti (un simple
// réordonnancement n'écrit rien).
function worksUpdatedEvent(
  authorId: string | null,
  decorator: DecoratorRow["decorator"],
  before: DecoratorWorkRow[],
  after: DecoratorWorkRow[]
) {
  const changes = AuditServicesImpl.changes(
    "decorator",
    { works: worksFactory(before) },
    { works: worksFactory(after) }
  )
  return changes.length === 0
    ? null
    : decoratorEventFactory(authorId, "decorator.updated", decorator, {
        changes,
      })
}

// Les décorateurs que l'on va supprimer, lus **avant** (ensuite ils ne se lisent plus), avec leur instantané (photo et
// noms des réalisations compris).
async function readDeletionForAudit(ids: string[], works: DecoratorWorkRow[]) {
  return auditSafely(async () => {
    const rows = await read.findByIds(ids)
    const entries = await Promise.all(
      rows.map(
        async ({ decorator }) =>
          [
            decorator.id,
            {
              decorator,
              source: {
                ...(await auditSourceFactory(decorator)),
                works: worksFactory(
                  works.filter((work) => work.decoratorId === decorator.id)
                ),
              },
            },
          ] as const
      )
    )
    return new Map(entries)
  })
}

// `decorator.deleted` : l'instantané du décorateur supprimé.
function deletedEvent(
  authorId: string | null,
  entry: {
    decorator: DecoratorRow["decorator"]
    source: Record<string, unknown>
  }
) {
  return decoratorEventFactory(authorId, "decorator.deleted", entry.decorator, {
    snapshot: AuditServicesImpl.values("decorator", entry.source),
  })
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
    return publicDecoratorDetailFactory(
      row,
      await read.findWorks([row.decorator.id])
    )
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
    const user =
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
    const event = await auditSafely(async () =>
      decoratorEventFactory(authorOf(user), "decorator.created", row, {
        input: AuditServicesImpl.values(
          "decorator",
          await auditSourceFactory(row)
        ),
      })
    )
    // Un décorateur repris de la V1 (`createdAt` imposé) a sa ligne datée de sa création, pour le seul rôle système.
    const dated = auditCreatedAt(user, createdAt)
    if (event) {
      await AuditServicesImpl.record(
        dated ? { ...event, createdAt: dated } : event
      )
    }
    return loadDecorator(row.id)
  },

  async update(id, dto) {
    const user =
      await AccountsServicesImpl.requirePermission("decorator:update")
    const decoratorId = unwrap(decoratorsValidator.validateId(id))
    const data = unwrap(decoratorsValidator.validateUpdate(dto))
    // L'avant se relit avant l'écriture (PostgreSQL ne rend pas l'ancienne ligne d'un `UPDATE … RETURNING`).
    const before = await auditSafely(() => read.findById(decoratorId))
    const row = await write.update(decoratorId, updateFactory(data))
    if (!row) throw new NotFound(DECORATOR_NOT_FOUND)
    // Les champs de texte seulement (la photo a sa propre action) ; rien n'est écrit quand rien ne change.
    const event = await auditSafely(() => {
      if (!before) return null
      const changes = AuditServicesImpl.changes(
        "decorator",
        auditTextSource(before.decorator),
        auditTextSource(row)
      )
      return changes.length === 0
        ? null
        : decoratorEventFactory(
            authorOf(user),
            "decorator.updated",
            row,
            { changes },
            toFullName(before.decorator)
          )
    })
    if (event) await AuditServicesImpl.record(event)
    return loadDecorator(row.id)
  },

  async updatePhoto(id, dto) {
    const user = await AccountsServicesImpl.requirePermission(
      "decorator:update-photo"
    )
    const decoratorId = unwrap(decoratorsValidator.validateId(id))
    const { photoId } = unwrap(decoratorsValidator.validateUpdatePhoto(dto))
    const current = await read.findById(decoratorId)
    if (!current) throw new NotFound(DECORATOR_NOT_FOUND)

    const previousPhotoId = current.decorator.photoId
    if (photoId === previousPhotoId) return decoratorFactory(current)
    if (photoId) await assertPhoto(photoId)
    // Le nom de l'ancienne photo se lit **avant** que son fichier soit retiré.
    const removed = await auditSafely(() => auditPhotoItems(previousPhotoId))
    if (!(await write.setPhoto(decoratorId, photoId))) {
      throw new NotFound(DECORATOR_NOT_FOUND)
    }
    // Une photo posée, remplacée ou retirée : `decorator.updated` avec le champ « Photo » (éléments ajoutés et retirés).
    const event = await auditSafely(async () => {
      if (!removed) return null
      const changes = AuditServicesImpl.changes(
        "decorator",
        { photoId: removed },
        { photoId: await auditPhotoItems(photoId) }
      )
      return changes.length === 0
        ? null
        : decoratorEventFactory(
            authorOf(user),
            "decorator.updated",
            current.decorator,
            {
              changes,
            }
          )
    })
    if (event) await AuditServicesImpl.record(event)
    if (previousPhotoId) await discardPhoto(previousPhotoId)
    return loadDecorator(decoratorId)
  },

  async listWorks(id) {
    await AccountsServicesImpl.requirePermission("decorator:read")
    const decoratorId = unwrap(decoratorsValidator.validateId(id))
    if (!(await read.findById(decoratorId))) {
      throw new NotFound(DECORATOR_NOT_FOUND)
    }
    return worksFactory(await read.findWorks([decoratorId]))
  },

  async replaceWorks(id, dto) {
    const user = await AccountsServicesImpl.requirePermission(
      "decorator:update-works"
    )
    const decoratorId = unwrap(decoratorsValidator.validateId(id))
    const { mediaIds } = unwrap(decoratorsValidator.validateReplaceWorks(dto))
    const current = await read.findById(decoratorId)
    if (!current) throw new NotFound(DECORATOR_NOT_FOUND)

    // Tout est vérifié avant la première destruction : une image refusée ne doit rien avoir effacé.
    const existing = await read.findWorks([decoratorId])
    const known = new Set(existing.map((work) => work.mediaId))
    const added = mediaIds.filter((mediaId) => !known.has(mediaId))
    for (const mediaId of added) await assertWork(mediaId)
    if ((await read.findUsedWorkMediaIds(added)).length > 0) {
      throw new Conflict(WORK_TAKEN)
    }

    const wanted = new Set(mediaIds)
    const kept = await discardWorks(
      existing.filter((work) => !wanted.has(work.mediaId))
    )
    // Un effacement incomplet n'ajoute ni ne réordonne rien.
    if (kept.length === 0) await write.setWorks(decoratorId, mediaIds)
    const remaining = await read.findWorks([decoratorId])
    // Écrit même après un effacement incomplet : ce qui est détruit doit être tracé.
    const event = await auditSafely(() =>
      worksUpdatedEvent(authorOf(user), current.decorator, existing, remaining)
    )
    if (event) await AuditServicesImpl.record(event)
    if (kept.length > 0) throw new BadGateway(WORKS_NOT_ERASED)
    return worksFactory(remaining)
  },

  async delete(id) {
    const user =
      await AccountsServicesImpl.requirePermission("decorator:delete")
    const decoratorId = unwrap(decoratorsValidator.validateId(id))
    const works = await read.findWorks([decoratorId])
    const before = await readDeletionForAudit([decoratorId], works)

    // Les fichiers d'abord : tant qu'une réalisation reste dans le stockage, le décorateur reste.
    const kept = await discardWorks(works)
    if (kept.length > 0) {
      const event = await auditSafely(() => {
        const entry = before?.get(decoratorId)
        return entry
          ? worksUpdatedEvent(authorOf(user), entry.decorator, works, kept)
          : null
      })
      if (event) await AuditServicesImpl.record(event)
      throw new BadGateway(DECORATOR_NOT_DELETED)
    }

    if (!(await write.delete(decoratorId))) {
      throw new NotFound(DECORATOR_NOT_FOUND)
    }
    const event = await auditSafely(() => {
      const entry = before?.get(decoratorId)
      return entry ? deletedEvent(authorOf(user), entry) : null
    })
    if (event) await AuditServicesImpl.record(event)
  },

  async deleteMany(dto) {
    const user =
      await AccountsServicesImpl.requirePermission("decorator:delete")
    const { ids } = unwrap(decoratorsValidator.validateDeleteMany(dto))
    const works = await read.findWorks(ids)
    const before = await readDeletionForAudit(ids, works)

    // Un seul effacement pour toute la demande ; ceux dont un fichier reste ne sont pas supprimés.
    const kept = await discardWorks(works)
    const blocked = new Set(kept.map((work) => work.decoratorId))
    const removable = ids.filter((id) => !blocked.has(id))
    const deleted = new Set(
      removable.length > 0 ? await write.deleteMany(removable) : []
    )

    // Une ligne par décorateur réellement supprimé, en un lot (`batchId`), dans l'ordre de la demande.
    const events = await auditSafely(() =>
      ids.flatMap((id) => {
        const entry = before?.get(id)
        return deleted.has(id) && entry
          ? [deletedEvent(authorOf(user), entry)]
          : []
      })
    )
    if (events?.length) await AuditServicesImpl.recordMany(events)

    // Un décorateur gardé a pu perdre une partie de ses images : ce qui est détruit doit être tracé.
    for (const id of ids.filter((id) => blocked.has(id))) {
      const event = await auditSafely(() => {
        const entry = before?.get(id)
        const own = (work: DecoratorWorkRow) => work.decoratorId === id
        return entry
          ? worksUpdatedEvent(
              authorOf(user),
              entry.decorator,
              works.filter(own),
              kept.filter(own)
            )
          : null
      })
      if (event) await AuditServicesImpl.record(event)
    }
    return deleteManyResultFactory(ids, deleted, blocked)
  },

  async isPublicPhoto(mediaId) {
    if (!mediaId.trim()) return false
    return read.isPhoto(mediaId)
  },

  async isPublicWork(mediaId) {
    if (!mediaId.trim()) return false
    return read.isWork(mediaId)
  },
}
