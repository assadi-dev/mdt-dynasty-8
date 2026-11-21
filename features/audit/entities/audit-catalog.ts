// Le catalogue d'audit : ce que le journal sait écrire, défini dans le code (comme le catalogue des permissions,
// `features/roles/entities/permissions.ts`). Rien ne s'y ajoute depuis l'interface. Cf. `decisions/historique-des-actions.md`.
//
// Trois choses : les **actions** (la clé écrite en base, sa ressource, sa catégorie, la forme de son `data`), les
// **catégories** (les familles de la page : vente, location, bien, client, compte, équipe, agence) et les **champs audités**
// de chaque ressource (la liste blanche : jamais un dump d'un DTO, jamais un secret).

// Les familles du journal : les puces de « Mes activités » en sont un sous-ensemble (`ACTIVITY_TYPES`) ; « équipe »
// (employés, comptes, rôles, suspensions) et « agence » (secteurs, marges, taxes, décorateurs, galerie) sont pour l'admin.
export const AUDIT_CATEGORIES = [
  "sale",
  "rental",
  "property",
  "client",
  "account",
  "team",
  "agency",
] as const
export type AuditCategory = (typeof AUDIT_CATEGORIES)[number]

// La ressource d'une action : le filtre fin, et la cible d'un historique de fiche. Une ressource s'ajoute ici quand
// la feature qui l'écrit est instrumentée.
export const AUDIT_RESOURCES = [
  "account",
  "client",
  "property",
  "transaction",
] as const
export type AuditResource = (typeof AUDIT_RESOURCES)[number]

// La forme du `data` d'une action : un événement n'a que son `context` ; une création écrit `input` (la saisie) ; une modification
// `changes` (ancien / nouveau de chaque champ qui change) ; une suppression `snapshot` ; une restauration relie la suppression
// d'origine dans son `context` (`deletedEntryId`).
export const AUDIT_KINDS = [
  "event",
  "created",
  "updated",
  "deleted",
  "restored",
] as const
export type AuditKind = (typeof AUDIT_KINDS)[number]

// Les clés ne changent jamais une fois écrites : le journal garde la clé.
export const AUDIT_ACTIONS = [
  "account.sign-in",
  "account.password-changed",
  "account.email-changed",
  "account.sessions-revoked",
  "account.deleted",
  "client.created",
  "client.updated",
  "client.deleted",
  "client.restored",
  "property.created",
  "property.updated",
  "property.deleted",
  "property.restored",
  "transaction.created",
  "transaction.updated",
  "transaction.deleted",
  "transaction.restored",
] as const
export type AuditAction = (typeof AUDIT_ACTIONS)[number]

// Une transaction est une « vente » ou une « location » selon son mode : `context.commercialMode` le dit, l'action seule non.
export const AUDIT_CATEGORY_BY_COMMERCIAL_MODE = "byCommercialMode" as const
export const AUDIT_COMMERCIAL_MODES = ["rental", "sale"] as const

type AuditActionDef = {
  resource: AuditResource
  kind: AuditKind
  category: AuditCategory | typeof AUDIT_CATEGORY_BY_COMMERCIAL_MODE
}

export const AUDIT_ACTION_CATALOG: Record<AuditAction, AuditActionDef> = {
  "account.sign-in": {
    resource: "account",
    kind: "event",
    category: "account",
  },
  "account.password-changed": {
    resource: "account",
    kind: "event",
    category: "account",
  },
  "account.email-changed": {
    resource: "account",
    kind: "event",
    category: "account",
  },
  "account.sessions-revoked": {
    resource: "account",
    kind: "event",
    category: "account",
  },
  "account.deleted": {
    resource: "account",
    kind: "event",
    category: "account",
  },
  "client.created": { resource: "client", kind: "created", category: "client" },
  "client.updated": { resource: "client", kind: "updated", category: "client" },
  "client.deleted": { resource: "client", kind: "deleted", category: "client" },
  "client.restored": {
    resource: "client",
    kind: "restored",
    category: "client",
  },
  "property.created": {
    resource: "property",
    kind: "created",
    category: "property",
  },
  "property.updated": {
    resource: "property",
    kind: "updated",
    category: "property",
  },
  "property.deleted": {
    resource: "property",
    kind: "deleted",
    category: "property",
  },
  "property.restored": {
    resource: "property",
    kind: "restored",
    category: "property",
  },
  "transaction.created": {
    resource: "transaction",
    kind: "created",
    category: AUDIT_CATEGORY_BY_COMMERCIAL_MODE,
  },
  "transaction.updated": {
    resource: "transaction",
    kind: "updated",
    category: AUDIT_CATEGORY_BY_COMMERCIAL_MODE,
  },
  "transaction.deleted": {
    resource: "transaction",
    kind: "deleted",
    category: AUDIT_CATEGORY_BY_COMMERCIAL_MODE,
  },
  "transaction.restored": {
    resource: "transaction",
    kind: "restored",
    category: AUDIT_CATEGORY_BY_COMMERCIAL_MODE,
  },
}

// La catégorie d'une ligne : celle de son action, ou, pour une transaction, celle de son mode (`null` quand le mode manque :
// l'écriture refuse la ligne plutôt que de la ranger au hasard).
export function categoryOf(
  action: AuditAction,
  context?: Record<string, unknown>
): AuditCategory | null {
  const { category } = AUDIT_ACTION_CATALOG[action]
  if (category !== AUDIT_CATEGORY_BY_COMMERCIAL_MODE) return category
  if (context?.commercialMode === "sale") return "sale"
  if (context?.commercialMode === "rental") return "rental"
  return null
}

// La nature d'un champ dit comment on le compare, comment on le stocke et comment la page l'affiche :
//  - `text`, `number`, `money` (dollars entiers), `boolean`, `date` (ISO) : la valeur brute ;
//  - `enum` : le code (le libellé vient de `options`) ;
//  - `reference` : `{ id, label }`, le nom figé (le journal reste lisible après un renommage) ;
//  - `rich` : un texte riche, en Markdown (la description d'un bien) ; la modification est ses blocs retirés et ajoutés ;
//  - `list` : des éléments `{ id, name }` ; la modification est ce qui est ajouté et retiré (photos : données brutes) ;
//  - `json` : une valeur structurée, comparée telle quelle.
export const AUDIT_FIELD_NATURES = [
  "text",
  "number",
  "money",
  "boolean",
  "date",
  "enum",
  "reference",
  "rich",
  "list",
  "json",
] as const
export type AuditFieldNature = (typeof AUDIT_FIELD_NATURES)[number]

export type AuditFieldDef = {
  // Le libellé écrit à la lecture : jamais stocké, une reformulation vaut aussi pour l'historique.
  label: string
  nature: AuditFieldNature
  // Pour une énumération : le libellé de chaque code.
  options?: Record<string, string>
}

// Les champs audités de chaque ressource, par ordre d'affichage. Les clés sont celles des DTO des features (`typeId`,
// `status`…) : une référence garde le nom de son champ (`clientId`) et porte `{ id, label }`. Un secret ou une donnée qui n'a pas
// sa place dans un journal n'y figure pas (aucun mot de passe, aucun jeton).
export const AUDIT_FIELDS: Record<
  AuditResource,
  Record<string, AuditFieldDef>
> = {
  // Les comptes n'ont que des événements : pas de champ.
  account: {},
  client: {
    firstName: { label: "Prénom", nature: "text" },
    lastName: { label: "Nom", nature: "text" },
    phone: { label: "Téléphone", nature: "text" },
    gender: {
      label: "Genre",
      nature: "enum",
      options: { male: "Homme", female: "Femme" },
    },
    isDead: { label: "Décédé", nature: "boolean" },
  },
  property: {
    name: { label: "Nom", nature: "text" },
    typeId: { label: "Type de bien", nature: "reference" },
    categoryId: { label: "Catégorie", nature: "reference" },
    tagline: { label: "Accroche", nature: "text" },
    description: { label: "Description", nature: "rich" },
    address: { label: "Adresse", nature: "text" },
    mapView: { label: "Localisation", nature: "json" },
    commercialMode: {
      label: "Mode de commercialisation",
      nature: "enum",
      options: { rental: "Location", sale: "Vente", both: "Location et vente" },
    },
    rentalPrice: { label: "Prix de location", nature: "money" },
    salePrice: { label: "Prix de vente", nature: "money" },
    isFurnished: { label: "Meublé", nature: "boolean" },
    chestType: {
      label: "Coffre",
      nature: "enum",
      options: {
        none: "Sans coffre",
        onRequest: "Sur demande",
        chest: "Avec coffre",
      },
    },
    chestCapacity: { label: "Capacité du coffre", nature: "number" },
    isOnline: { label: "En ligne", nature: "boolean" },
    isAvailable: { label: "Disponible", nature: "boolean" },
    photos: { label: "Photos", nature: "list" },
  },
  transaction: {
    clientId: { label: "Client", nature: "reference" },
    propertyId: { label: "Bien", nature: "reference" },
    transactionTypeId: { label: "Type de transaction", nature: "reference" },
    status: {
      label: "Statut",
      nature: "enum",
      options: {
        ongoing: "En cours",
        terminated: "Résilié",
        investigation: "Perquisition",
        missing: "Disparition",
        deceased: "Décès",
      },
    },
    keyCount: { label: "Nombre de clés", nature: "number" },
    keyNumber: { label: "Numéro de clé", nature: "text" },
    invoiceNumber: { label: "N° facture", nature: "text" },
    basePrice: { label: "Prix de base", nature: "money" },
    taxes: { label: "Taxes", nature: "json" },
    total: { label: "Total", nature: "money" },
  },
}

// Le texte d'une recherche, sans casse ni accents (« Éclipse » trouve « eclipse »). La **même** fonction écrit `searchText`
// et normalise ce que la personne tape : la comparaison se fait entre deux textes normalisés.
export function normalizeSearchText(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
}
