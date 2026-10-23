import type { z } from "zod"

import { NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import type { ClientsSqlInfer } from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ValidationError } from "@/lib/errors"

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

function clientFactory(row: ClientsSqlInfer): Client {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    phone: row.phone ?? "",
    gender: row.gender,
    isDead: row.isDead,
    // PROVISOIRE : ces deux compteurs ne viennent encore d'aucune table, donc 0, pour que la carte
    // affiche « 0 contrat • 0 document » comme la maquette (`ntHuv`). Ce 0 veut dire « pas encore
    // compté », pas « aucun ». À remplacer par les vrais totaux quand les features existent :
    //  - `contractCount` : les contrats du client, depuis `sale-locations` ;
    //  - `documentCount` : les fichiers du client, depuis `storage/`.
    // Passer par leurs services (`SaleLocationsServicesImpl`…), jamais par leurs repositories ; pour une
    // page de clients, en un seul comptage groupé par client plutôt qu'une requête par carte.
    contractCount: 0,
    documentCount: 0,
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

export const ClientsServicesImpl: ClientsServices = {
  async getById(id) {
    await AccountsServicesImpl.requirePermission("client:read")
    const row = await ClientsReadRepositoriesImpl.findById(
      unwrap(clientsValidator.validateId(id))
    )
    if (!row) throw new NotFound(CLIENT_NOT_FOUND)
    return clientFactory(row)
  },

  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("client:read")
    const params = unwrap(clientsValidator.validateList(query))
    const { rows, total } = await ClientsReadRepositoriesImpl.findPage(params)
    return toPaginated(rows.map(clientFactory), total, params)
  },

  async create(dto) {
    await AccountsServicesImpl.requirePermission("client:create")
    const data = unwrap(clientsValidator.validateCreate(dto))
    const row = await ClientsWriteRepositoriesImpl.create({
      ...data,
      phone: data.phone || null,
    })
    return clientFactory(row)
  },

  async update(id, dto) {
    await AccountsServicesImpl.requirePermission("client:update")
    const clientId = unwrap(clientsValidator.validateId(id))
    const data = unwrap(clientsValidator.validateUpdate(dto))
    const row = await ClientsWriteRepositoriesImpl.update(
      clientId,
      updateFactory(data)
    )
    if (!row) throw new NotFound(CLIENT_NOT_FOUND)
    return clientFactory(row)
  },

  async delete(id) {
    await AccountsServicesImpl.requirePermission("client:delete")
    const clientId = unwrap(clientsValidator.validateId(id))
    if (!(await ClientsWriteRepositoriesImpl.delete(clientId))) {
      throw new NotFound(CLIENT_NOT_FOUND)
    }
  },

  async deleteMany(dto) {
    await AccountsServicesImpl.requirePermission("client:delete")
    const { ids } = unwrap(clientsValidator.validateDeleteMany(dto))
    const deleted = new Set(await ClientsWriteRepositoriesImpl.deleteMany(ids))
    return manyResultFactory(ids, deleted)
  },

  async declareDeathMany(dto) {
    await AccountsServicesImpl.requirePermission("client:update")
    const { ids, isDead } = unwrap(
      clientsValidator.validateDeclareDeathMany(dto)
    )
    const updated = new Set(
      await ClientsWriteRepositoriesImpl.setIsDeadMany(ids, isDead)
    )
    return manyResultFactory(ids, updated)
  },
}
