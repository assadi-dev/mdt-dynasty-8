import type { z } from "zod"

import { creationDates } from "@/core/dates"
import { NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { ClientsWithCountsSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { ValidationError } from "@/lib/errors"
import { toFullName } from "@/lib/full-name"

import type { Client, ManyClientsResult, UpdateClientDto } from "./dto/schema"
import { clientsValidator } from "./dto/validator"
import type { ClientsSqlUpdate } from "./entities/repository"
import type { ClientsServices } from "./entities/services"
import { ClientsReadRepositoriesImpl } from "./repositories/read"
import { ClientsWriteRepositoriesImpl } from "./repositories/write"

const CLIENT_NOT_FOUND = "Client introuvable."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function clientFactory(row: ClientsWithCountsSqlInfer): Client {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    phone: row.phone ?? "",
    gender: row.gender,
    isDead: row.isDead,
    // Les compteurs viennent de la vue `clients_with_counts` : les locations et ventes du client (`transactions`,
    // sans les supprimées), et PROVISOIRE pour les documents : 0 pour tous, aucune table ne les rattache encore
    // à un client (cf. `database/drizzle/schemas/clients-with-counts.ts`).
    contractCount: row.contractCount,
    documentCount: row.documentCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

// Un téléphone vide = pas de numéro (null en base). Les champs absents ne sont pas touchés.
function updateFactory({
  phone,
  ...fields
}: UpdateClientDto): ClientsSqlUpdate {
  return {
    ...fields,
    ...(phone !== undefined && { phone: phone || null }),
  }
}

// Un id absent des clients traités n'existe pas ou est supprimé : c'est le seul échec possible
// pour l'instant (une règle comme « client lié à une vente » ajoutera ses raisons ici).
// Les deux listes gardent l'ordre de la demande.
function manyResultFactory(
  ids: string[],
  done: Set<string>
): ManyClientsResult {
  return {
    success: ids.filter((id) => done.has(id)),
    fail: ids
      .filter((id) => !done.has(id))
      .map((id) => ({ id, reason: CLIENT_NOT_FOUND })),
  }
}

// L'événement du journal d'audit pour un client : son nom figé (« Prénom Nom ») et son téléphone, que la recherche retrouve. Un
// client renommé garde aussi son ancien nom parmi les termes de recherche : chercher l'ancien nom retrouve la modification.
function auditEventFactory(
  authorId: string | null,
  action: "client.created" | "client.updated" | "client.deleted",
  client: Pick<
    ClientsWithCountsSqlInfer,
    "id" | "firstName" | "lastName" | "phone"
  >,
  data: NonNullable<RecordAuditDto["data"]>,
  formerName?: string
): RecordAuditDto {
  const label = toFullName(client)
  return {
    authorId,
    action,
    targetId: client.id,
    targetLabel: label,
    searchTerms: [
      client.phone,
      formerName !== label ? formerName : undefined,
    ].filter((term): term is string => Boolean(term)),
    data,
  }
}

// Les clients lus avant l'écriture que l'écriture a traités, dans l'ordre de la demande : l'ordre de la base n'est pas celui des
// lignes du journal.
function processedRows(
  ids: string[],
  rows: ClientsWithCountsSqlInfer[],
  done: Set<string>
) {
  const byId = new Map(rows.map((row) => [row.id, row]))
  return ids.flatMap((id) => {
    const row = byId.get(id)
    return row && done.has(id) ? [row] : []
  })
}

// Relit le client avec ses compteurs : la ligne qu'un repository d'écriture rend n'a que les colonnes de la table.
async function loadClient(id: string) {
  const row = await ClientsReadRepositoriesImpl.findById(id)
  if (!row) throw new NotFound(CLIENT_NOT_FOUND)
  return clientFactory(row)
}

export const ClientsServicesImpl: ClientsServices = {
  async getById(id) {
    await AccountsServicesImpl.requirePermission("client:read")
    return loadClient(unwrap(clientsValidator.validateId(id)))
  },

  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("client:read")
    const params = unwrap(clientsValidator.validateList(query))
    const { rows, total } = await ClientsReadRepositoriesImpl.findPage(params)
    return toPaginated(rows.map(clientFactory), total, params)
  },

  async create(dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("client:create")
    const { createdAt, ...data } = unwrap(clientsValidator.validateCreate(dto))
    const row = await ClientsWriteRepositoriesImpl.create({
      ...data,
      phone: data.phone || null,
      ...creationDates(createdAt),
    })
    const client = await loadClient(row.id)
    await AuditServicesImpl.record(
      auditEventFactory(currentUser.employeeId, "client.created", client, {
        input: AuditServicesImpl.values("client", client),
      })
    )
    return client
  },

  async update(id, dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("client:update")
    const clientId = unwrap(clientsValidator.validateId(id))
    const data = unwrap(clientsValidator.validateUpdate(dto))
    // L'avant : le journal écrit ce qui a changé, ancien et nouveau.
    const before = await ClientsReadRepositoriesImpl.findById(clientId)
    if (!before) throw new NotFound(CLIENT_NOT_FOUND)
    const row = await ClientsWriteRepositoriesImpl.update(
      clientId,
      updateFactory(data)
    )
    if (!row) throw new NotFound(CLIENT_NOT_FOUND)
    const client = await loadClient(row.id)
    // Une modification qui ne change rien (les mêmes valeurs renvoyées) n'écrit aucune ligne.
    const changes = AuditServicesImpl.changes("client", before, data)
    if (changes.length > 0) {
      await AuditServicesImpl.record(
        auditEventFactory(
          currentUser.employeeId,
          "client.updated",
          client,
          { changes },
          toFullName(before)
        )
      )
    }
    return client
  },

  async delete(id) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("client:delete")
    const clientId = unwrap(clientsValidator.validateId(id))
    // L'avant : le journal garde l'instantané du client supprimé (de quoi le restaurer et le reconnaître).
    const before = await ClientsReadRepositoriesImpl.findById(clientId)
    if (!before) throw new NotFound(CLIENT_NOT_FOUND)
    if (!(await ClientsWriteRepositoriesImpl.delete(clientId))) {
      throw new NotFound(CLIENT_NOT_FOUND)
    }
    await AuditServicesImpl.record(
      auditEventFactory(currentUser.employeeId, "client.deleted", before, {
        snapshot: AuditServicesImpl.values("client", before),
      })
    )
  },

  async deleteMany(dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("client:delete")
    const { ids } = unwrap(clientsValidator.validateDeleteMany(dto))
    const before = await ClientsReadRepositoriesImpl.findByIds(ids)
    const deleted = new Set(await ClientsWriteRepositoriesImpl.deleteMany(ids))
    // Une ligne par client réellement supprimé ; elles partagent un lot (`recordMany`).
    await AuditServicesImpl.recordMany(
      processedRows(ids, before, deleted).map((row) =>
        auditEventFactory(currentUser.employeeId, "client.deleted", row, {
          snapshot: AuditServicesImpl.values("client", row),
        })
      )
    )
    return manyResultFactory(ids, deleted)
  },

  async declareDeathMany(dto) {
    const currentUser =
      await AccountsServicesImpl.requirePermission("client:update")
    const { ids, isDead } = unwrap(
      clientsValidator.validateDeclareDeathMany(dto)
    )
    const before = await ClientsReadRepositoriesImpl.findByIds(ids)
    const updated = new Set(
      await ClientsWriteRepositoriesImpl.setIsDeadMany(ids, isDead)
    )
    // Poser l'état qu'un client a déjà n'est pas un échec, mais n'est pas non plus une modification : pas de ligne.
    await AuditServicesImpl.recordMany(
      processedRows(ids, before, updated).flatMap((row) => {
        const changes = AuditServicesImpl.changes("client", row, { isDead })
        return changes.length > 0
          ? [
              auditEventFactory(currentUser.employeeId, "client.updated", row, {
                changes,
              }),
            ]
          : []
      })
    )
    return manyResultFactory(ids, updated)
  },
}
