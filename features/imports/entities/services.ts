import type {
  ImportTransactionDto,
  ImportTransactionResult,
} from "../dto/schema"

export type ImportsServices = {
  // `import:run` (réservée au rôle système). Reprend **une** location ou vente de la V1 (`ImportTransactionDto`) :
  // retrouve le client, le bien, le vendeur et le type de transaction par leur identité, crée ce qui manque
  // légitimement (un client « entreprise », un vendeur supprimé de la V1, archivé), écrit la transaction avec ses dates, son
  // prix et ses taxes figés, et sa ligne de suivi. Idempotente : une transaction déjà reprise n'est pas réécrite
  // (`status: "existing"`). `dryRun` : résout et vérifie sans rien écrire (`"ready"`).
  // Lève UnauthenticatedError, ForbiddenError, ValidationError, et BadRequest quand un lien est introuvable ou ambigu.
  transaction(dto: ImportTransactionDto): Promise<ImportTransactionResult>
}
