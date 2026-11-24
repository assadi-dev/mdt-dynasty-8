import type {
  ImportPropertyDto,
  ImportPropertyResult,
  ImportTransactionDto,
  ImportTransactionResult,
} from "../dto/schema"

export type ImportsServices = {
  // `import:run` (réservée au rôle système). Reprend **une** location ou vente de la V1 (`ImportTransactionDto`) :
  // retrouve le client, le bien, le vendeur et le type de transaction par leur identité, crée ce qui manque
  // légitimement (un client « entreprise », un vendeur supprimé de la V1, archivé), écrit la transaction avec ses dates, son
  // prix et ses taxes figés, sa ligne de suivi et sa ligne du journal d'audit (« Vente ajoutée » ou « Location ajoutée » : **de son
  // vendeur**, **à sa date de création**), le tout dans une seule transaction SQL. Idempotente : une transaction déjà reprise n'est pas
  // réécrite (`status: "existing"`), mais sa ligne du journal est créée si elle manque, sinon **mise à jour** (`audit: "created" | "updated"`) :
  // relancer la reprise remplit le journal des transactions reprises avant lui. `dryRun` : résout et vérifie sans rien écrire (`"ready"`).
  // Lève UnauthenticatedError, ForbiddenError, ValidationError, et BadRequest quand un lien est introuvable ou ambigu.
  transaction(dto: ImportTransactionDto): Promise<ImportTransactionResult>

  // `import:run` (réservée au rôle système). Reprend **un** bien de la V1 tel que l'export l'a écrit (`ImportPropertyDto`) : le
  // retrouve par son **nom** ; s'il existe, met à jour ce qui diffère (champs de contenu et, si elles diffèrent, photos), sinon le
  // crée. Inscrit aussi son ajout dans le journal d'audit (« Bien ajouté » : **de la session qui lance la reprise**, **à la date de
  // création du bien**), posée si elle manque, réécrite sinon, y compris pour un bien déjà à jour (`audit: "created" | "updated"`) ; un bien
  // du même nom créé dans l'application (autre date de création) n'est pas touché. Ne touche jamais à `isOnline` ni à `isAvailable` d'un
  // bien existant (états de gestion), ni à ses dates. Les photos se
  // reconnaissent par nom d'origine et taille : un premier appel sans `mediaIds` dit si elles sont à envoyer
  // (`status: "photos-required"`, rien n'est écrit), le second les pose. Idempotente : relancée, rien ne change (`unchanged`).
  // Lève UnauthenticatedError, ForbiddenError, ValidationError, et BadRequest (catégorie ou type inconnus, nom ambigu).
  property(dto: ImportPropertyDto): Promise<ImportPropertyResult>
}
