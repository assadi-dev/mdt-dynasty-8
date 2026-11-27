import type { z } from "zod"

import { NotFound } from "@/core/http/http-errors"
import { toPaginated } from "@/core/params"
import {
  clientIdSchema,
  createClientSchema,
  declareDeathManyClientsSchema,
  deleteManyClientsSchema,
  listClientsSchema,
  updateClientSchema,
  type Client,
  type CreateClientDto,
  type DeclareDeathManyClientsDto,
  type DeleteManyClientsDto,
  type DeleteManyClientsResult,
  type ListClientsDto,
  type ManyClientsResult,
  type UpdateClientDto,
} from "@/features/clients/dto/schema"
import { ValidationError } from "@/lib/errors"

// Données fictives, pour travailler sans base et pour les tests. Ce dossier n'est importé que par
// `services/clients.api.ts` (jamais par un composant ou un hook). Les fonctions respectent la forme
// async et les erreurs des vraies (mêmes schémas de validation, mêmes `NotFound`).

// La page appelle l'API réelle (`/api/v1/client…`, `features/clients`). `NEXT_PUBLIC_USE_CLIENTS_MOCK=true`
// la ramène sur ce mock, sans base de données ; les tests le posent (`vitest.setup.ts`).
export const USE_CLIENTS_MOCK =
  process.env.NEXT_PUBLIC_USE_CLIENTS_MOCK === "true"

// Un délai réseau simulé, pour voir les squelettes et les états de chargement.
const LATENCY_MS = process.env.NODE_ENV === "test" ? 0 : 350

const NOT_FOUND = "Client introuvable."

type SeedClient = [
  lastName: string,
  firstName: string,
  gender: Client["gender"],
  phone: string,
  contractCount: number,
  documentCount: number,
  isDead?: boolean,
]

// Les neuf premiers sont ceux de la maquette (« BO Clients V4 - Cards »), avec leurs nombres de
// contrats puis de documents ; pour les suivants, le nombre de documents se déduit du rang.
const SEED: SeedClient[] = [
  ["Drake", "Malick", "male", "555-0064", 3, 4],
  ["Gates", "Joseph Merlin", "male", "555-0607", 1, 1],
  ["Vance", "Elias", "male", "555-4715", 2, 2],
  ["Lyons", "Romy", "female", "555-2148", 0, 0],
  ["Makua", "Gadalero", "male", "555-3391", 4, 3, true],
  ["Zachariassen", "Eli", "male", "555-7720", 1, 1],
  ["Parker", "Harley", "female", "555-9034", 2, 0, true],
  ["De Obaldia", "Carmelo", "male", "555-1256", 1, 2],
  ["Prince", "Cassidy", "female", "555-6689", 3, 3],
  ["Weston", "Dominic", "male", "555-0142", 2, 3],
  ["Carter", "Owen", "male", "555-0119", 1, 2],
  ["Callahan", "Willy", "male", "555-0166", 0, 1, true],
  ["Spencer", "Dante", "male", "", 1, 4],
  ["Dupont", "Jean", "male", "555-0101", 0, 3],
  ["Moreau", "Camille", "female", "555-0102", 2, 3],
  ["Laurent", "Nathan", "male", "", 0, 0],
  ["Bernard", "Léa", "female", "555-0104", 5, 1],
  ["Petit", "Hugo", "male", "555-0105", 1, 4],
  ["Roux", "Chloé", "female", "555-0106", 0, 3],
  ["Fournier", "Lucas", "male", "", 3, 0],
  ["Girard", "Manon", "female", "555-0108", 1, 2],
  ["Lambert", "Théo", "male", "555-0109", 2, 0],
  ["Fontaine", "Inès", "female", "555-0110", 0, 2],
  ["Rousseau", "Maxime", "male", "555-0111", 1, 0],
  ["Vincent", "Sarah", "female", "555-0112", 2, 3, true],
  ["Muller", "Antoine", "male", "555-0113", 0, 0],
  ["Lefèvre", "Jade", "female", "555-0114", 4, 4],
  ["Faure", "Louis", "male", "555-0115", 1, 4],
  ["André", "Emma", "female", "555-0116", 0, 3],
  ["Mercier", "Raphaël", "male", "", 2, 3],
  ["Blanc", "Alice", "female", "555-0118", 1, 2],
  ["Guerin", "Noah", "male", "555-0120", 3, 2],
  ["Boyer", "Zoé", "female", "555-0121", 0, 2],
  ["Garnier", "Ethan", "male", "555-0122", 1, 0],
  ["Chevalier", "Lina", "female", "555-0123", 2, 3],
  ["Francois", "Adam", "male", "555-0124", 1, 2, true],
  ["Perrin", "Clara", "female", "555-0125", 0, 1],
  ["Morin", "Tom", "male", "555-0126", 2, 1],
  ["Mathieu", "Anna", "female", "", 1, 0],
  ["Clement", "Paul", "male", "555-0128", 1, 1],
]

const DAY_MS = 24 * 60 * 60 * 1000

const idOf = (index: number) =>
  `mock-client-${String(index + 1).padStart(3, "0")}`

// Les clients de départ ont été ajoutés un par jour, le premier de la liste le plus récemment (hier) : la page, les
// plus récents d'abord, les montre dans l'ordre de la maquette. Un client ajouté ensuite passe devant.
function seedClients(): Client[] {
  const now = Date.now()
  return SEED.map(
    (
      [
        lastName,
        firstName,
        gender,
        phone,
        contractCount,
        documentCount,
        isDead,
      ],
      index
    ) => {
      const createdAt = new Date(now - (index + 1) * DAY_MS)
      return {
        id: idOf(index),
        lastName,
        firstName,
        gender,
        phone,
        isDead: isDead ?? false,
        contractCount,
        documentCount,
        createdAt,
        updatedAt: createdAt,
      }
    }
  )
}

let store = seedClients()
let nextIndex = store.length

const wait = () =>
  LATENCY_MS > 0
    ? new Promise<void>((resolve) => setTimeout(resolve, LATENCY_MS))
    : Promise.resolve()

// Une copie : l'appelant ne doit pas pouvoir modifier le « serveur » par référence.
const copy = (client: Client): Client => ({
  ...client,
  createdAt: new Date(client.createdAt),
  updatedAt: new Date(client.updatedAt),
})

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function findIndexOrThrow(id: string) {
  const index = store.findIndex((client) => client.id === id)
  if (index === -1) throw new NotFound(NOT_FOUND)
  return index
}

const COMPARATORS = {
  lastName: (a: Client, b: Client) =>
    a.lastName.localeCompare(b.lastName, "fr"),
  firstName: (a: Client, b: Client) =>
    a.firstName.localeCompare(b.firstName, "fr"),
  createdAt: (a: Client, b: Client) =>
    a.createdAt.getTime() - b.createdAt.getTime(),
  updatedAt: (a: Client, b: Client) =>
    a.updatedAt.getTime() - b.updatedAt.getTime(),
} satisfies Record<string, (a: Client, b: Client) => number>

// Chaque mot de la recherche se retrouve dans le prénom, le nom ou le téléphone, comme côté SQL.
function matchesSearch(client: Client, terms: string[]) {
  const haystack = [client.firstName, client.lastName, client.phone].map(
    (value) => value.toLowerCase()
  )
  return terms.every((term) => haystack.some((value) => value.includes(term)))
}

export const ClientsMock = {
  async list(query: ListClientsDto = {}) {
    await wait()
    const params = unwrap(listClientsSchema.safeParse(query))
    const terms = params.search.toLowerCase().split(/\s+/).filter(Boolean)
    const direction = params.orderDirection === "asc" ? 1 : -1
    const comparator = COMPARATORS[params.orderBy]

    const matching = store
      .filter(
        (client) =>
          (params.gender === undefined || client.gender === params.gender) &&
          (params.isDead === undefined || client.isDead === params.isDead) &&
          matchesSearch(client, terms)
      )
      // `id` départage les ex æquo, comme côté SQL.
      .sort((a, b) => direction * comparator(a, b) || a.id.localeCompare(b.id))

    const start = (params.page - 1) * params.pageSize
    const items = matching.slice(start, start + params.pageSize).map(copy)
    return toPaginated(items, matching.length, params)
  },

  async get(id: string) {
    await wait()
    return copy(store[findIndexOrThrow(unwrap(clientIdSchema.safeParse(id)))])
  },

  async create(dto: CreateClientDto) {
    await wait()
    const data = unwrap(createClientSchema.safeParse(dto))
    const now = new Date()
    const client: Client = {
      id: idOf(nextIndex++),
      ...data,
      contractCount: 0,
      documentCount: 0,
      createdAt: now,
      updatedAt: now,
    }
    store = [client, ...store]
    return copy(client)
  },

  async update(id: string, dto: UpdateClientDto) {
    await wait()
    const clientId = unwrap(clientIdSchema.safeParse(id))
    const data = unwrap(updateClientSchema.safeParse(dto))
    const index = findIndexOrThrow(clientId)
    const updated: Client = {
      ...store[index],
      ...data,
      updatedAt: new Date(),
    }
    store = store.map((client, position) =>
      position === index ? updated : client
    )
    return copy(updated)
  },

  async remove(id: string) {
    await wait()
    const index = findIndexOrThrow(unwrap(clientIdSchema.safeParse(id)))
    store = store.filter((_, position) => position !== index)
  },

  async removeMany(
    dto: DeleteManyClientsDto
  ): Promise<DeleteManyClientsResult> {
    await wait()
    const { ids } = unwrap(deleteManyClientsSchema.safeParse(dto))
    const existing = new Set(store.map((client) => client.id))
    const deleted = new Set(ids.filter((id) => existing.has(id)))
    store = store.filter((client) => !deleted.has(client.id))
    return {
      success: ids.filter((id) => deleted.has(id)),
      fail: ids
        .filter((id) => !deleted.has(id))
        .map((id) => ({ id, reason: NOT_FOUND })),
    }
  },

  async declareDeathMany(
    dto: DeclareDeathManyClientsDto
  ): Promise<ManyClientsResult> {
    await wait()
    const { ids, isDead } = unwrap(declareDeathManyClientsSchema.safeParse(dto))
    const existing = new Set(store.map((client) => client.id))
    const found = new Set(ids.filter((id) => existing.has(id)))
    const now = new Date()
    store = store.map((client) =>
      found.has(client.id) ? { ...client, isDead, updatedAt: now } : client
    )
    return {
      success: ids.filter((id) => found.has(id)),
      fail: ids
        .filter((id) => !found.has(id))
        .map((id) => ({ id, reason: NOT_FOUND })),
    }
  },

  // Remet les données de départ (tests).
  reset() {
    store = seedClients()
    nextIndex = store.length
  },
}
