import type {
  ClientsSqlInfer,
  ClientsSqlInsert,
  ClientsWithCountsSqlInfer,
} from "@/db/schemas"

import type { ListClientsQuery } from "../dto/schema"

// Champs modifiables d'un client, tous facultatifs (modification partielle).
export type ClientsSqlUpdate = Partial<
  Pick<
    ClientsSqlInsert,
    "firstName" | "lastName" | "phone" | "gender" | "isDead"
  >
>

// Les lectures rendent la ligne de la vue `clients_with_counts` : le client et ses compteurs (contrats,
// documents). Les clients supprimés (suppression douce) n'y figurent pas : ils ne sont jamais renvoyés.
export interface IClientsReadRepository {
  findById(id: string): Promise<ClientsWithCountsSqlInfer | null>
  // Les clients trouvés, dans un ordre quelconque : un identifiant inconnu ou supprimé n'y figure pas. Le journal d'audit les lit
  // avant une suppression ou une action groupée, pour en garder l'instantané ou l'état d'avant.
  findByIds(ids: string[]): Promise<ClientsWithCountsSqlInfer[]>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le
  // nombre de pages qu'elles font (`totalPage`, 0 sans résultat).
  findPage(query: ListClientsQuery): Promise<{
    rows: ClientsWithCountsSqlInfer[]
    total: number
    totalPage: number
  }>
}

export interface IClientsWriteRepository {
  create(data: ClientsSqlInsert): Promise<ClientsSqlInfer>
  // null si le client n'existe pas (ou plus).
  update(id: string, data: ClientsSqlUpdate): Promise<ClientsSqlInfer | null>
  // Suppression douce. false si le client n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà
  // supprimé n'y figure pas.
  deleteMany(ids: string[]): Promise<string[]>
  // Pose `isDead` sur les clients trouvés. Renvoie les ids des clients trouvés, qu'ils aient
  // changé d'état ou non (poser l'état qu'ils ont déjà n'est pas un échec) : un identifiant
  // inconnu ou supprimé n'y figure pas.
  setIsDeadMany(ids: string[], isDead: boolean): Promise<string[]>
}
