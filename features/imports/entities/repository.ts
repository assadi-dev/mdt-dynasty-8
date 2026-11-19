import type {
  ClientsSqlInfer,
  ClientsSqlInsert,
  EmployeesSqlInfer,
  EmployeesSqlInsert,
  PropertiesSqlInfer,
  TransactionsSqlInfer,
  TransactionsSqlInsert,
  TransactionStatsSqlInsert,
  TransactionTypesSqlInfer,
} from "@/db/schemas"

// La reprise n'a pas d'identifiant de la V1 à relire : chaque fiche se retrouve par son **identité** (noms et date de
// création de la V1). Ces lectures rendent donc les fiches créées à un instant donné, et le service compare les noms
// (casse, accents et ponctuation ignorés : il n'y a qu'une poignée de fiches par seconde).
export interface IImportsReadRepository {
  // Les clients non supprimés créés à cet instant.
  findClientsCreatedAt(createdAt: Date): Promise<ClientsSqlInfer[]>
  // Les fiches d'employé créées à cet instant, **archivées comprises** : un vendeur supprimé de la V1 est une fiche
  // archivée de la V2.
  findEmployeesCreatedAt(createdAt: Date): Promise<EmployeesSqlInfer[]>
  // Les biens non supprimés créés à cet instant.
  findPropertiesCreatedAt(
    createdAt: Date
  ): Promise<Pick<PropertiesSqlInfer, "id" | "name">[]>
  // Les types de transaction (les marges) non supprimés.
  findTransactionTypes(): Promise<TransactionTypesSqlInfer[]>
  // Une transaction non supprimée du même client, bien et type, créée au même instant : la reprise l'a déjà écrite.
  findTransaction(key: {
    clientId: string
    propertyId: string
    transactionTypeId: string
    createdAt: Date
  }): Promise<Pick<TransactionsSqlInfer, "id"> | null>
}

// Une fiche que la transaction reprise référence : elle existe (`id`), ou la reprise la crée avec elle (`create`).
export type ImportedReference<TInsert> = { id: string } | { create: TInsert }

// La ligne de suivi (`transaction_stats`) de la transaction qui vient d'être écrite : une règle du service
// (`TransactionStatsServicesImpl.trackingRow`), que le repository ne fait qu'appliquer dans la même transaction SQL.
export type ImportedTracking = (
  transaction: TransactionsSqlInfer
) => TransactionStatsSqlInsert

export type ImportedTransactionWrite = {
  client: ImportedReference<ClientsSqlInsert>
  seller: ImportedReference<EmployeesSqlInsert>
  transaction: Omit<TransactionsSqlInsert, "clientId" | "sellerId">
  track: ImportedTracking
}

export interface IImportsWriteRepository {
  // Écrit, dans **une seule transaction SQL**, la fiche du client et celle du vendeur si elles manquent, la transaction
  // et sa ligne de suivi : tout est écrit, ou rien (une reprise interrompue ne laisse jamais une fiche sans sa
  // transaction). Les dates (`createdAt`, `updatedAt`) sont celles de la V1.
  createTransaction(
    write: ImportedTransactionWrite
  ): Promise<TransactionsSqlInfer>
}
