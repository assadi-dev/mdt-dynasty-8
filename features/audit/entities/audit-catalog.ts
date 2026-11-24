// Le catalogue d'audit : ce que le journal sait écrire, défini dans le code (comme le catalogue des permissions,
// `features/roles/entities/permissions.ts`). Rien ne s'y ajoute depuis l'interface. Cf. `decisions/historique-des-actions.md`.
//
// Trois choses : les **actions** (la clé écrite en base, sa ressource, sa catégorie, la forme de son `data`), les
// **catégories** (les familles de la page : vente, location, bien, client, compte, équipe, sécurité, paramètres, agence) et les **champs audités**
// de chaque ressource (la liste blanche : jamais un dump d'un DTO, jamais un secret).

// Les familles du journal : les puces de « Mes activités » en sont un sous-ensemble (`ACTIVITY_TYPES`) ; « équipe » (fiches des
// employés, suspensions), « sécurité » (les rôles et leurs permissions : qui a le droit de quoi), « paramètres » (les secteurs, les marges,
// les taxes, les types et catégories de biens : les réglages de l'agence) et « agence » (décorateurs, galerie, biens d'exception, liens) sont pour l'admin.
export const AUDIT_CATEGORIES = [
  "sale",
  "rental",
  "property",
  "client",
  "account",
  "team",
  "security",
  "settings",
  "agency",
  "private",
] as const
export type AuditCategory = (typeof AUDIT_CATEGORIES)[number]

// Les catégories que **seul le rôle système** lit (décidé le 22/11/2026) : « privé » (les favoris personnels des employés). Les autres
// lecteurs du journal, même avec `audit-log:read-all`, ne les voient ni dans la liste, ni dans le détail, ni dans le filtre ; « Mes
// activités » ne les montre à personne (elles ne figurent pas dans `ACTIVITY_TYPES`).
export const AUDIT_SYSTEM_ONLY_CATEGORIES: readonly AuditCategory[] = [
  "private",
]

// La ressource d'une action : le filtre fin, et la cible d'un historique de fiche. Une ressource s'ajoute ici quand
// la feature qui l'écrit est instrumentée.
export const AUDIT_RESOURCES = [
  "account",
  "client",
  "database",
  "decorator",
  "employee",
  "featured-property",
  "gallery",
  "link",
  "property",
  "property-category",
  "property-type",
  "role",
  "tax",
  "transaction",
  "transaction-type",
  "zone",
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
  "employee.created",
  "employee.updated",
  "employee.deleted",
  "employee.suspended",
  "employee.suspension-lifted",
  "role.created",
  "role.updated",
  "role.deleted",
  "zone.created",
  "zone.updated",
  "zone.deleted",
  "transaction-type.created",
  "transaction-type.updated",
  "transaction-type.deleted",
  "tax.created",
  "tax.updated",
  "tax.deleted",
  "decorator.created",
  "decorator.updated",
  "decorator.deleted",
  "gallery.updated",
  "featured-property.updated",
  "property-type.created",
  "property-type.updated",
  "property-type.deleted",
  "property-category.created",
  "property-category.updated",
  "property-category.deleted",
  "link.created",
  "link.updated",
  "link.deleted",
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
  "database.truncated",
] as const
export type AuditAction = (typeof AUDIT_ACTIONS)[number]

// Une transaction est une « vente » ou une « location » selon son mode : `context.commercialMode` le dit, l'action seule non.
export const AUDIT_CATEGORY_BY_COMMERCIAL_MODE = "byCommercialMode" as const
export const AUDIT_COMMERCIAL_MODES = ["rental", "sale"] as const

// Un lien utile est de l'« agence » (un lien public, vu de toute l'équipe) ou un favori **personnel** rangé dans « privé » (que le seul rôle
// système lit) : `context.linkScope` le dit (`agency` ou `personal`), l'action seule non. Un lien qui change de portée est de l'agence (il
// l'était, ou il le devient).
export const AUDIT_CATEGORY_BY_LINK_SCOPE = "byLinkScope" as const
export const AUDIT_LINK_SCOPES = ["agency", "personal"] as const

// Les marqueurs de catégorie qui se lisent dans le `context` de la ligne : sans lui, l'écriture refuse la ligne.
export const AUDIT_CONTEXT_CATEGORIES = [
  AUDIT_CATEGORY_BY_COMMERCIAL_MODE,
  AUDIT_CATEGORY_BY_LINK_SCOPE,
] as const

type AuditActionDef = {
  resource: AuditResource
  kind: AuditKind
  category:
    | AuditCategory
    | typeof AUDIT_CATEGORY_BY_COMMERCIAL_MODE
    | typeof AUDIT_CATEGORY_BY_LINK_SCOPE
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
  // L'équipe : la fiche d'un employé (créée avec son compte, modifiée — son grade et son affectation comprises —, archivée sans compte)
  // et ses suspensions (des événements : leur `context` porte le motif et les dates).
  "employee.created": {
    resource: "employee",
    kind: "created",
    category: "team",
  },
  "employee.updated": {
    resource: "employee",
    kind: "updated",
    category: "team",
  },
  "employee.deleted": {
    resource: "employee",
    kind: "deleted",
    category: "team",
  },
  "employee.suspended": {
    resource: "employee",
    kind: "event",
    category: "team",
  },
  "employee.suspension-lifted": {
    resource: "employee",
    kind: "event",
    category: "team",
  },
  // Les rôles et leurs permissions : qui a donné quels droits à qui, une famille à part (« sécurité »). Le grade attribué à un employé
  // reste `employee.updated` (champ `roleId`, catégorie « équipe »).
  // La base de données vidée (feature `database/`) : un événement de sécurité, la première ligne du journal qui repart de zéro (le vidage
  // efface le journal d'avant). Son `context` dit quelle base, qui l'a lancé et ce qui est parti.
  "database.truncated": {
    resource: "database",
    kind: "event",
    category: "security",
  },
  "role.created": { resource: "role", kind: "created", category: "security" },
  "role.updated": { resource: "role", kind: "updated", category: "security" },
  "role.deleted": { resource: "role", kind: "deleted", category: "security" },
  // Les paramètres : les secteurs (la ressource s'appelle `zone`, la page « Secteurs »), une famille à part (« paramètres »).
  "zone.created": { resource: "zone", kind: "created", category: "settings" },
  "zone.updated": { resource: "zone", kind: "updated", category: "settings" },
  "zone.deleted": { resource: "zone", kind: "deleted", category: "settings" },
  // Les marges (la ressource s'appelle `transaction-type`, la page « Marges ») : un réglage de l'agence, comme les secteurs.
  "transaction-type.created": {
    resource: "transaction-type",
    kind: "created",
    category: "settings",
  },
  "transaction-type.updated": {
    resource: "transaction-type",
    kind: "updated",
    category: "settings",
  },
  "transaction-type.deleted": {
    resource: "transaction-type",
    kind: "deleted",
    category: "settings",
  },
  // Les taxes : un réglage de l'agence, comme les marges et les secteurs (catégorie « paramètres »).
  "tax.created": { resource: "tax", kind: "created", category: "settings" },
  "tax.updated": { resource: "tax", kind: "updated", category: "settings" },
  "tax.deleted": { resource: "tax", kind: "deleted", category: "settings" },
  // L'agence : les décorateurs (l'annuaire du catalogue public ; sa photo est un champ de `decorator.updated`).
  "decorator.created": {
    resource: "decorator",
    kind: "created",
    category: "agency",
  },
  "decorator.updated": {
    resource: "decorator",
    kind: "updated",
    category: "agency",
  },
  "decorator.deleted": {
    resource: "decorator",
    kind: "deleted",
    category: "agency",
  },
  // La galerie de l'accueil : un bloc unique publié d'un coup (« Publier la galerie »), une seule action, `gallery.updated`, qui écrit ce
  // que la publication a changé (catégories, biens, visibilité, ordre).
  "gallery.updated": {
    resource: "gallery",
    kind: "updated",
    category: "agency",
  },
  // Les biens d'exception de l'accueil : même mécanique que la galerie, un bloc publié d'un coup (« Publier »), une seule action.
  "featured-property.updated": {
    resource: "featured-property",
    kind: "updated",
    category: "agency",
  },
  // Les types et les catégories de biens : des référentiels réglés par l'agence (catégorie « paramètres »), comme les secteurs. Rendre
  // plusieurs types ou catégories visibles ou masqués est `*.updated` (champ `isVisible`), une ligne par élément.
  "property-type.created": {
    resource: "property-type",
    kind: "created",
    category: "settings",
  },
  "property-type.updated": {
    resource: "property-type",
    kind: "updated",
    category: "settings",
  },
  "property-type.deleted": {
    resource: "property-type",
    kind: "deleted",
    category: "settings",
  },
  "property-category.created": {
    resource: "property-category",
    kind: "created",
    category: "settings",
  },
  "property-category.updated": {
    resource: "property-category",
    kind: "updated",
    category: "settings",
  },
  "property-category.deleted": {
    resource: "property-category",
    kind: "deleted",
    category: "settings",
  },
  // Les liens utiles, **personnels compris** (décidé le 22/11/2026) : un lien de l'agence est de l'« agence », un favori personnel est
  // « privé », lisible du seul rôle système (`context.linkScope`). Rendre un lien public ou le reprendre est `link.updated` (champ `isPublic`).
  "link.created": {
    resource: "link",
    kind: "created",
    category: AUDIT_CATEGORY_BY_LINK_SCOPE,
  },
  "link.updated": {
    resource: "link",
    kind: "updated",
    category: AUDIT_CATEGORY_BY_LINK_SCOPE,
  },
  "link.deleted": {
    resource: "link",
    kind: "deleted",
    category: AUDIT_CATEGORY_BY_LINK_SCOPE,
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

// Le titre d'une action, écrit à la lecture (jamais stocké : une reformulation vaut aussi pour l'historique). Une transaction se dit
// « vente » ou « location » selon son mode (`AUDIT_TRANSACTION_TITLES`).
export const AUDIT_ACTION_TITLES: Record<AuditAction, string> = {
  "account.sign-in": "Connexion",
  "account.password-changed": "Mot de passe modifié",
  "account.email-changed": "Adresse e-mail modifiée",
  "account.sessions-revoked": "Sessions fermées",
  "account.deleted": "Compte supprimé",
  "database.truncated": "Base de données vidée",
  "employee.created": "Employé ajouté",
  "employee.updated": "Employé modifié",
  "employee.deleted": "Employé supprimé",
  "employee.suspended": "Employé suspendu",
  "employee.suspension-lifted": "Suspension levée",
  "role.created": "Rôle ajouté",
  "role.updated": "Rôle modifié",
  "role.deleted": "Rôle supprimé",
  "zone.created": "Secteur ajouté",
  "zone.updated": "Secteur modifié",
  "zone.deleted": "Secteur supprimé",
  "transaction-type.created": "Marge ajoutée",
  "transaction-type.updated": "Marge modifiée",
  "transaction-type.deleted": "Marge supprimée",
  "tax.created": "Taxe ajoutée",
  "tax.updated": "Taxe modifiée",
  "tax.deleted": "Taxe supprimée",
  "decorator.created": "Décorateur ajouté",
  "decorator.updated": "Décorateur modifié",
  "decorator.deleted": "Décorateur supprimé",
  "gallery.updated": "Galerie modifiée",
  "featured-property.updated": "Biens d'exception modifiés",
  "property-type.created": "Type de bien ajouté",
  "property-type.updated": "Type de bien modifié",
  "property-type.deleted": "Type de bien supprimé",
  "property-category.created": "Catégorie de bien ajoutée",
  "property-category.updated": "Catégorie de bien modifiée",
  "property-category.deleted": "Catégorie de bien supprimée",
  "link.created": "Lien ajouté",
  "link.updated": "Lien modifié",
  "link.deleted": "Lien supprimé",
  "client.created": "Client ajouté",
  "client.updated": "Client modifié",
  "client.deleted": "Client supprimé",
  "client.restored": "Client restauré",
  "property.created": "Bien ajouté",
  "property.updated": "Bien modifié",
  "property.deleted": "Bien supprimé",
  "property.restored": "Bien restauré",
  "transaction.created": "Location ou vente ajoutée",
  "transaction.updated": "Location ou vente modifiée",
  "transaction.deleted": "Location ou vente supprimée",
  "transaction.restored": "Location ou vente restaurée",
}

export const AUDIT_TRANSACTION_TITLES: Record<
  (typeof AUDIT_COMMERCIAL_MODES)[number],
  Partial<Record<AuditAction, string>>
> = {
  sale: {
    "transaction.created": "Vente ajoutée",
    "transaction.updated": "Vente modifiée",
    "transaction.deleted": "Vente supprimée",
    "transaction.restored": "Vente restaurée",
  },
  rental: {
    "transaction.created": "Location ajoutée",
    "transaction.updated": "Location modifiée",
    "transaction.deleted": "Location supprimée",
    "transaction.restored": "Location restaurée",
  },
}

// Les ressources dont une suppression se restaure (la suppression douce se lève). Un compte supprimé n'en fait pas partie : la ligne
// `user` a disparu (`decisions/historique-des-actions.md`, « Restauration »).
export const AUDIT_RESTORABLE_RESOURCES: readonly AuditResource[] = [
  "client",
  "property",
  "transaction",
]

// La catégorie d'une ligne : celle de son action ; pour une transaction, celle de son mode ; pour un lien, « agence » ou « privé »
// selon sa portée (`null` quand le contexte manque : l'écriture refuse la ligne plutôt que de la ranger au hasard).
export function categoryOf(
  action: AuditAction,
  context?: Record<string, unknown>
): AuditCategory | null {
  const { category } = AUDIT_ACTION_CATALOG[action]
  if (category === AUDIT_CATEGORY_BY_COMMERCIAL_MODE) {
    if (context?.commercialMode === "sale") return "sale"
    if (context?.commercialMode === "rental") return "rental"
    return null
  }
  if (category === AUDIT_CATEGORY_BY_LINK_SCOPE) {
    if (context?.linkScope === "agency") return "agency"
    if (context?.linkScope === "personal") return "private"
    return null
  }
  return category
}

// La nature d'un champ dit comment on le compare, comment on le stocke et comment la page l'affiche :
//  - `text`, `number`, `money` (dollars entiers), `percent` (un pourcentage entier : 20 pour 20 %), `boolean`, `date` (ISO) : la valeur
//    brute ;
//  - `enum` : le code (le libellé vient de `options`) ;
//  - `reference` : `{ id, label }`, le nom figé (le journal reste lisible après un renommage) ;
//  - `rich` : un texte riche, en Markdown (la description d'un bien) ; la modification est ses blocs retirés et ajoutés ;
//  - `list` : des éléments `{ id, name }` ; la modification est ce qui est ajouté et retiré (photos : données brutes) ;
//  - `json` : une valeur structurée, comparée telle quelle.
export const AUDIT_FIELD_NATURES = [
  "text",
  "number",
  "money",
  "percent",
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
  // La base vidée n'est qu'un événement : ce qu'elle porte est dans son `context`.
  database: {},
  // La fiche d'un employé. **Jamais d'adresse e-mail ni de mot de passe** : le compte de connexion n'a pas de champ ici (l'e-mail d'un
  // compte supprimé est anonymisé, le journal ne doit pas le garder). L'IBAN est stocké en clair, comme partout (`decisions/…`).
  // Le grade est une référence figée `{ id, label }` (le nom du rôle), l'affectation et les secteurs des listes, la photo une liste d'un
  // fichier (id du média et nom du fichier, jamais son contenu).
  employee: {
    firstName: { label: "Prénom", nature: "text" },
    lastName: { label: "Nom", nature: "text" },
    gender: {
      label: "Genre",
      nature: "enum",
      options: { male: "Homme", female: "Femme" },
    },
    birthDate: { label: "Date de naissance", nature: "date" },
    phone: { label: "Téléphone", nature: "text" },
    iban: { label: "IBAN", nature: "text" },
    sectors: { label: "Secteurs", nature: "list" },
    zoneIds: { label: "Affectation", nature: "list" },
    roleId: { label: "Grade", nature: "reference" },
    photoId: { label: "Photo", nature: "list" },
  },
  // Un rôle : son nom, son rang (celui que la page affiche, de 1 : l'Admin ; le `level` de la base, de 0, plus un) et ses permissions, **telles qu'on les stocke** (`client:read`, ou `client:*` pour le
  // contrôle total d'une ressource : celui-ci reste un seul élément, les actions qu'une feature ajoutera plus tard n'y changent rien).
  // Chaque permission est un élément `{ id, name }` dont l'id est la clé (`client:read`) ; la vue en écrit le libellé à la lecture.
  role: {
    name: { label: "Nom", nature: "text" },
    rank: { label: "Rang", nature: "number" },
    permissions: { label: "Permissions", nature: "list" },
  },
  // Un type et une catégorie de biens : leur nom et leur visibilité (visible dans les filtres du catalogue public).
  "property-type": {
    name: { label: "Nom", nature: "text" },
    isVisible: { label: "Visible", nature: "boolean" },
  },
  "property-category": {
    name: { label: "Nom", nature: "text" },
    isVisible: { label: "Visible", nature: "boolean" },
  },
  // Un lien utile : son titre, sa description (facultative), son adresse et sa portée (`isPublic` : un lien de l'agence, vu de toute
  // l'équipe, ou un favori personnel).
  link: {
    title: { label: "Titre", nature: "text" },
    description: { label: "Description", nature: "text" },
    url: { label: "Adresse", nature: "text" },
    isPublic: { label: "Lien de l'agence", nature: "boolean" },
  },
  // Les biens d'exception de l'accueil : jusqu'à cinq biens ordonnés, **le premier est la grande carte**. `properties` est la liste des biens
  // (ajoutés et retirés) ; `order`, leurs noms dans l'ordre d'affichage, restreints à ce qui était déjà placé (ajouter ou retirer n'est
  // pas réordonner) ; `mainProperty`, le bien de la grande carte : il change aussi quand un ajout ou un retrait fait passer un autre bien
  // en tête, ce que l'ordre restreint ne dirait pas.
  "featured-property": {
    properties: { label: "Biens", nature: "list" },
    order: { label: "Ordre", nature: "json" },
    mainProperty: { label: "Grande carte", nature: "reference" },
  },
  // La galerie de l'accueil. Les catégories, les catégories masquées et les biens sont des listes (éléments ajoutés et retirés ; un bien
  // s'écrit « Catégorie › Bien » : le même bien dans deux catégories est deux éléments). **L'ordre est le sujet d'une publication**
  // (glisser-déposer) : `categoryOrder` et `propertyOrder` sont les noms **dans l'ordre d'affichage**, restreints à ce qui était déjà
  // dans la galerie (ajouter ou retirer n'est pas réordonner) ; `propertyOrder` regroupe les biens par catégorie, **les catégories
  // rangées par nom** (réordonner les catégories ne change pas l'ordre des biens).
  gallery: {
    categories: { label: "Catégories", nature: "list" },
    hiddenCategories: { label: "Catégories masquées", nature: "list" },
    properties: { label: "Biens", nature: "list" },
    categoryOrder: { label: "Ordre des catégories", nature: "json" },
    propertyOrder: { label: "Ordre des biens", nature: "json" },
  },
  // Une taxe : son nom, son type (fixe ou pourcentage) et sa valeur, **écrite selon le type** — un `amount` en dollars pour une taxe
  // fixe, un `rate` en pourcentage pour une taxe en pourcentage (l'autre est vide) : « 500 $ » et « 7 % » ne se mélangent pas —, et sa
  // description (facultative).
  tax: {
    name: { label: "Nom", nature: "text" },
    type: {
      label: "Type",
      nature: "enum",
      options: { fixed: "Fixe", percent: "Pourcentage" },
    },
    amount: { label: "Montant", nature: "money" },
    rate: { label: "Taux", nature: "percent" },
    description: { label: "Description", nature: "text" },
  },
  // Un décorateur (l'annuaire du catalogue public) : son identité, ses coordonnées (publiques dans le catalogue), son expérience, son
  // temps de création moyen, ce qu'il décore et sa photo (une liste d'un fichier : id du média et nom du fichier, jamais son contenu).
  decorator: {
    firstName: { label: "Prénom", nature: "text" },
    lastName: { label: "Nom", nature: "text" },
    phone: { label: "Téléphone", nature: "text" },
    email: { label: "Adresse e-mail", nature: "text" },
    experience: { label: "Expérience", nature: "text" },
    averageCreationTime: { label: "Temps de création moyen", nature: "text" },
    decorationType: { label: "Type de décoration", nature: "text" },
    photoId: { label: "Photo", nature: "list" },
  },
  // Une marge : son nom, son pourcentage, son sens (le prix augmente ou baisse), ce qu'elle commercialise et son secteur (facultatif :
  // une référence figée `{ id, label }`, le nom du secteur).
  "transaction-type": {
    name: { label: "Nom", nature: "text" },
    value: { label: "Pourcentage", nature: "percent" },
    operator: {
      label: "Sens",
      nature: "enum",
      options: { increase: "Augmentation", decrease: "Réduction" },
    },
    commercialMode: {
      label: "Mode de commercialisation",
      nature: "enum",
      options: { rental: "Location", sale: "Vente" },
    },
    zoneId: { label: "Secteur", nature: "reference" },
  },
  // Un secteur : son nom et sa description (facultative).
  zone: {
    name: { label: "Nom", nature: "text" },
    description: { label: "Description", nature: "text" },
  },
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
