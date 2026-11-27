import type {
  TransactionsSqlInfer,
  TransactionsSqlInsert,
  TransactionStatsSqlInfer,
  TransactionStatsSqlInsert,
} from "@/db/schemas"

import type { ListTransactionsQuery } from "../dto/schema"

// Ce qu'une modification peut écrire, tout facultatif (modification partielle). Le vendeur et la date de la
// transaction ne changent jamais.
export type TransactionsSqlUpdate = Partial<
  Omit<
    TransactionsSqlInsert,
    "id" | "sellerId" | "createdAt" | "updatedAt" | "deletedAt"
  >
>

// La ligne de suivi (`transaction_stats`) que doit avoir une transaction qui vient d'être écrite, d'après la
// ligne d'avant (`null` si elle n'en avait pas). C'est une règle du service (`TransactionStatsServicesImpl.
// trackingRow`) : le repository ne fait que l'appliquer, dans la même transaction SQL que l'écriture.
export type TrackingRow = (
  transaction: TransactionsSqlInfer,
  previous: TransactionStatsSqlInfer | null
) => TransactionStatsSqlInsert

// Une ligne de la liste : la transaction et le nom de ses liens. Les fiches liées sont lues même
// supprimées en douce : l'historique d'une vente reste lisible.
export type TransactionRow = {
  transaction: TransactionsSqlInfer
  client: {
    id: string
    firstName: string
    lastName: string
    phone: string | null
  }
  property: {
    id: string
    name: string
    // Obligatoire : tout bien a une catégorie.
    category: string
    // Facultatif : `null` pour un bien sans type.
    type: string | null
  }
  seller: { id: string; firstName: string; lastName: string }
  // Le secteur de la marge de la transaction (jointure gauche, zones supprimées comprises) : `null` sans secteur.
  zoneId: string | null
  zoneName: string | null
}

// Les transactions supprimées (suppression douce) ne sont jamais renvoyées.
export interface ITransactionsReadRepository {
  findById(id: string): Promise<TransactionRow | null>
  // Les transactions qui existent parmi `ids`, dans un ordre quelconque : un identifiant inconnu ou supprimé n'y figure pas. Le
  // journal d'audit les lit avant une suppression groupée, pour en garder l'instantané.
  findByIds(ids: string[]): Promise<TransactionRow[]>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le nombre de
  // pages qu'elles font (`totalPage`, 0 sans résultat).
  findPage(query: ListTransactionsQuery): Promise<{
    rows: TransactionRow[]
    total: number
    totalPage: number
  }>
}

// La création et le changement de statut mettent à jour la ligne de suivi de la transaction (`track`), la
// suppression la retire (une transaction supprimée est traitée comme si elle n'avait jamais existé) : toujours
// dans la même transaction SQL, les deux réussissent ou échouent ensemble.
export interface ITransactionsWriteRepository {
  create(
    data: TransactionsSqlInsert,
    track: TrackingRow
  ): Promise<TransactionsSqlInfer>
  // null si la transaction n'existe pas (ou plus). Sans `track`, la ligne de suivi n'est pas touchée : ce que
  // la modification change (clés, facture) ne la concerne pas.
  update(
    id: string,
    data: TransactionsSqlUpdate,
    track?: TrackingRow
  ): Promise<TransactionsSqlInfer | null>
  // Donne le même statut à plusieurs transactions. Seules celles qui ne l'ont pas encore sont écrites (leur ligne
  // de suivi avec), les autres ne bougent pas. Renvoie les ids des transactions qui existent, toutes au statut
  // demandé : un identifiant inconnu ou supprimé n'y figure pas.
  setStatusMany(
    ids: string[],
    status: TransactionsSqlInfer["status"],
    track: TrackingRow
  ): Promise<string[]>
  // Suppression douce, et retrait de la ligne de suivi. false si la transaction n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce, et retrait des lignes de suivi. Renvoie les ids réellement supprimés : un identifiant
  // inconnu ou déjà supprimé n'y figure pas.
  deleteMany(ids: string[]): Promise<string[]>
}
