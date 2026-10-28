import type {
  SaleLocationsSqlInfer,
  SaleLocationsSqlInsert,
} from "@/db/schemas"

import type { ListSaleLocationsQuery } from "../dto/schema"

// Champs modifiables d'une transaction, tous facultatifs (modification partielle) : le reste est figé à
// la création.
export type SaleLocationsSqlUpdate = Partial<
  Pick<
    SaleLocationsSqlInsert,
    "status" | "keyCount" | "keyNumber" | "invoiceNumber"
  >
>

// Une ligne de la liste : la transaction et le nom de ses liens. Les fiches liées sont lues même
// supprimées en douce : l'historique d'une vente reste lisible.
export type SaleLocationRow = {
  saleLocation: SaleLocationsSqlInfer
  client: {
    id: string
    firstName: string
    lastName: string
    phone: string | null
  }
  property: {
    id: string
    name: string
    category: string | null
    type: string
  }
  seller: { id: string; firstName: string; lastName: string }
}

// Les transactions supprimées (suppression douce) ne sont jamais renvoyées.
export interface ISaleLocationsReadRepository {
  findById(id: string): Promise<SaleLocationRow | null>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le nombre de
  // pages qu'elles font (`totalPage`, 0 sans résultat).
  findPage(query: ListSaleLocationsQuery): Promise<{
    rows: SaleLocationRow[]
    total: number
    totalPage: number
  }>
}

export interface ISaleLocationsWriteRepository {
  create(data: SaleLocationsSqlInsert): Promise<SaleLocationsSqlInfer>
  // null si la transaction n'existe pas (ou plus).
  update(
    id: string,
    data: SaleLocationsSqlUpdate
  ): Promise<SaleLocationsSqlInfer | null>
  // Suppression douce. false si la transaction n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà supprimé
  // n'y figure pas.
  deleteMany(ids: string[]): Promise<string[]>
}
