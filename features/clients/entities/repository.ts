import type { ClientsSqlInfer, ClientsSqlInsert } from "@/db/schemas"

import type { ListClientsQuery } from "../dto/schema"

// Champs modifiables d'un client, tous facultatifs (modification partielle).
export type ClientsSqlUpdate = Partial<
  Pick<
    ClientsSqlInsert,
    "firstName" | "lastName" | "phone" | "gender" | "isDead"
  >
>

// Les clients supprimés (suppression douce) ne sont jamais renvoyés.
export interface IClientsReadRepository {
  findById(id: string): Promise<ClientsSqlInfer | null>
  // Une page filtrée et triée, et le nombre total de lignes qui correspondent aux filtres.
  findPage(
    query: ListClientsQuery
  ): Promise<{ rows: ClientsSqlInfer[]; total: number }>
}

export interface IClientsWriteRepository {
  create(data: ClientsSqlInsert): Promise<ClientsSqlInfer>
  // null si le client n'existe pas (ou plus).
  update(id: string, data: ClientsSqlUpdate): Promise<ClientsSqlInfer | null>
  // Suppression douce. false si le client n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce. Renvoie le nombre de clients réellement supprimés : un identifiant
  // inconnu ou déjà supprimé ne compte pas.
  deleteMany(ids: string[]): Promise<number>
}
