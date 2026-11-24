import type {
  AuditLogsSqlInsert,
  ClientsSqlInfer,
  ClientsSqlInsert,
  EmployeesSqlInfer,
  EmployeesSqlInsert,
  PropertiesSqlInfer,
  PropertiesSqlInsert,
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
  // Une transaction non supprimée du même client, bien et type, créée au même instant : la reprise l'a déjà écrite. La ligne entière :
  // le journal de la transaction se refait depuis ce qui est en base (vendeur, prix, taxes), pas depuis la demande.
  findTransaction(key: {
    clientId: string
    propertyId: string
    transactionTypeId: string
    createdAt: Date
  }): Promise<TransactionsSqlInfer | null>

  // ── Biens ──
  // Les catégories et les types de propriété non supprimés (la reprise les désigne par leur nom).
  findPropertyCategories(): Promise<{ id: string; name: string }[]>
  findPropertyTypes(): Promise<{ id: string; name: string }[]>
  // Les biens non supprimés qui portent ce nom (casse et espaces autour ignorés) : la reprise retrouve un bien par son nom.
  findPropertiesByName(name: string): Promise<PropertiesSqlInfer[]>
  // Les photos actives d'un bien, dans l'ordre (la première est la couverture) : de quoi les reconnaître, sans les relire.
  findPropertyPhotos(
    propertyId: string
  ): Promise<{ originalName: string; size: number }[]>
}

// Une fiche que la transaction reprise référence : elle existe (`id`), ou la reprise la crée avec elle (`create`).
export type ImportedReference<TInsert> = { id: string } | { create: TInsert }

// La ligne de suivi (`transaction_stats`) de la transaction qui vient d'être écrite : une règle du service
// (`TransactionStatsServicesImpl.trackingRow`), que le repository ne fait qu'appliquer dans la même transaction SQL.
export type ImportedTracking = (
  transaction: TransactionsSqlInfer
) => TransactionStatsSqlInsert

// La ligne du journal d'audit (`audit_logs`) de la transaction qui vient d'être écrite : l'ajout de la transaction, **de son vendeur et à
// sa date de création** (une règle du service, que le repository ne fait qu'appliquer dans la même transaction SQL, comme le suivi).
export type ImportedJournal = (
  transaction: TransactionsSqlInfer
) => AuditLogsSqlInsert

// Ce que l'écriture de la ligne du journal a fait : elle manquait (`created`) ou existait déjà et a été réécrite (`updated`).
export type ImportedJournalWrite = "created" | "updated"

export type ImportedTransactionWrite = {
  client: ImportedReference<ClientsSqlInsert>
  seller: ImportedReference<EmployeesSqlInsert>
  transaction: Omit<TransactionsSqlInsert, "clientId" | "sellerId">
  track: ImportedTracking
  journal: ImportedJournal
}

export interface IImportsWriteRepository {
  // ── Biens ──
  // Écrit la ligne d'un bien (description en document TipTap, dates de la V1) : ses photos se posent ensuite, par
  // `PropertyPhotosServicesImpl`.
  createProperty(values: PropertiesSqlInsert): Promise<PropertiesSqlInfer>
  // Met à jour les champs qui ont changé ; `updatedAt` passe à maintenant. Rien d'autre ne bouge.
  updateProperty(
    id: string,
    changes: Partial<PropertiesSqlInsert>
  ): Promise<void>
  // **Retire pour de bon** la ligne d'un bien que la reprise vient d'écrire et dont les photos n'ont pas pu être posées :
  // un bien sans photo n'existe pas (la V2 l'exige), et rien d'autre ne le référence encore.
  removeProperty(id: string): Promise<void>

  // Écrit, dans **une seule transaction SQL**, la fiche du client et celle du vendeur si elles manquent, la transaction,
  // sa ligne de suivi et sa ligne du journal d'audit : tout est écrit, ou rien (une reprise interrompue ne laisse jamais une fiche
  // sans sa transaction, ni une transaction sans son journal). Les dates (`createdAt`, `updatedAt`) sont celles de la V1.
  createTransaction(
    write: ImportedTransactionWrite
  ): Promise<TransactionsSqlInfer>

  // Pose la ligne du journal d'une fiche **reprise** (une transaction déjà reprise, un bien : les reprises d'avant le journal n'en ont
  // pas) : si une ligne de cette action existe pour cette cible, elle est **réécrite** (auteur, date, libellés, saisie), sinon elle est
  // créée. Une seule fois par fiche : relancée, la reprise ne double jamais la ligne. Seule écriture de `imports/` qui modifie le
  // journal (qui ne se réécrit jamais ailleurs : 5ᵉ exception de `convention-code-metier.md`).
  upsertJournal(row: AuditLogsSqlInsert): Promise<ImportedJournalWrite>
}
