import { z } from "zod"

import {
  CLIENT_GENDERS,
  CLIENT_SEARCH_MAX_LENGTH,
  CLIENT_SORT_FIELDS,
} from "@/features/clients/dto/schema"
import {
  EMPLOYEE_SORT_FIELDS,
  EMPLOYEE_STATUSES,
} from "@/features/employees/dto/schema"
import {
  TRANSACTION_SORT_FIELDS,
  TRANSACTION_STATUSES,
} from "@/features/transactions/dto/schema"
import {
  TRANSACTION_COMMERCIAL_MODES,
  TRANSACTION_TYPE_NO_ZONE,
} from "@/features/transaction-types/dto/schema"

// Une page d'outil tient dans le contexte du modèle : 10 éléments par défaut, 50 au plus (l'API en accepte 100).
export const MCP_PAGE_SIZE_DEFAULT = 10
export const MCP_PAGE_SIZE_MAX = 50

// Les entrées d'un outil sont décrites **pour le modèle** (`describe`) : ce sont elles qu'il lit pour choisir ses
// paramètres. Schémas plats, volontairement distincts de ceux des features (`listClientsSchema` accepte aussi du texte
// de query string, ce qu'un modèle n'envoie pas) ; le service de la feature revalide de toute façon.
const paginationFields = {
  page: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe("Numéro de la page, à partir de 1 (défaut 1)."),
  pageSize: z
    .number()
    .int()
    .min(1)
    .max(MCP_PAGE_SIZE_MAX)
    .optional()
    .describe(
      `Éléments par page, ${MCP_PAGE_SIZE_MAX} au plus (défaut ${MCP_PAGE_SIZE_DEFAULT}). Pour tout parcourir, incrémenter \`page\` jusqu'à \`pageCount\`.`
    ),
  orderDirection: z
    .enum(["asc", "desc"])
    .optional()
    .describe("Sens du tri : asc (croissant) ou desc (décroissant, défaut)."),
}

export const mcpListClientsInputSchema = z.object({
  search: z
    .string()
    .max(CLIENT_SEARCH_MAX_LENGTH)
    .optional()
    .describe(
      "Mots à retrouver dans le prénom, le nom ou le téléphone du client (tous les mots, quel que soit l'ordre)."
    ),
  gender: z
    .enum(CLIENT_GENDERS)
    .optional()
    .describe(
      "Genre du client : male (homme) ou female (femme). Absent : tous."
    ),
  isDead: z
    .boolean()
    .optional()
    .describe(
      "true : seulement les clients décédés ; false : seulement les vivants. Absent : tous."
    ),
  orderBy: z
    .enum(CLIENT_SORT_FIELDS)
    .optional()
    .describe(
      "Champ de tri : lastName (nom), firstName (prénom), createdAt (création, défaut) ou updatedAt (dernière modification)."
    ),
  ...paginationFields,
})

export type McpListClientsInput = z.infer<typeof mcpListClientsInputSchema>

// Les mots de la V1 pour les statuts et les modes : ce sont ceux que l'utilisateur emploie (« résilié », « perquisition »),
// que le modèle doit pouvoir rattacher à la valeur technique. Les mêmes que l'interface (`constants/transaction.ts`).
export const MCP_STATUS_LABELS = {
  ongoing: "En cours",
  terminated: "Résilié",
  investigation: "Perquisition",
  missing: "Disparition",
  deceased: "Décès",
} as const satisfies Record<(typeof TRANSACTION_STATUSES)[number], string>

export const MCP_COMMERCIAL_MODE_LABELS = {
  rental: "Location",
  sale: "Vente",
} as const satisfies Record<
  (typeof TRANSACTION_COMMERCIAL_MODES)[number],
  string
>

const idField = (what: string) =>
  z
    .string()
    .trim()
    .min(1)
    .describe(
      `Identifiant ${what} (une valeur \`id\` rendue par un autre outil).`
    )

export const mcpGetClientInputSchema = z.object({
  id: idField("du client"),
})

export type McpGetClientInput = z.infer<typeof mcpGetClientInputSchema>

export const mcpGetTransactionInputSchema = z.object({
  id: idField("de la location ou de la vente"),
})

export type McpGetTransactionInput = z.infer<
  typeof mcpGetTransactionInputSchema
>

// Les filtres d'une liste de transactions, communs à `list_transactions` et `list_client_transactions`. Les listes d'identifiants
// sont de vrais tableaux (le service accepte aussi du texte séparé par des virgules, qu'un modèle n'a pas à produire).
const transactionFilterFields = {
  search: z
    .string()
    .max(CLIENT_SEARCH_MAX_LENGTH)
    .optional()
    .describe(
      "Mots à retrouver dans le nom du bien, le client (nom, téléphone), le vendeur, le numéro de clé ou de facture (tous les mots, quel que soit l'ordre). Convient pour retrouver une personne par son nom, vendeur compris."
    ),
  statuses: z
    .array(z.enum(TRANSACTION_STATUSES))
    .min(1)
    .optional()
    .describe(
      "Statuts à garder (l'un ou l'autre) : ongoing (En cours), terminated (Résilié), investigation (Perquisition), missing (Disparition), deceased (Décès). Absent : tous."
    ),
  commercialMode: z
    .enum(TRANSACTION_COMMERCIAL_MODES)
    .optional()
    .describe("rental (location) ou sale (vente). Absent : les deux."),
  transactionTypeIds: z
    .array(z.string().trim().min(1))
    .min(1)
    .optional()
    .describe(
      "Identifiants des types de transaction (les marges), l'un ou l'autre. Les valeurs viennent de `get_filter_options`."
    ),
  zoneIds: z
    .array(z.string().trim().min(1))
    .min(1)
    .optional()
    .describe(
      `Identifiants des secteurs (Nord, Sud…), l'un ou l'autre : le secteur de la marge de la transaction. \`${TRANSACTION_TYPE_NO_ZONE}\` garde aussi les transactions dont la marge n'a pas de secteur. Les valeurs viennent de \`get_filter_options\`.`
    ),
  categoryId: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      "Identifiant de la catégorie du bien. Les valeurs viennent de `get_filter_options`."
    ),
  propertyTypeId: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      "Identifiant du type du bien (Appartement, Garage…). Les valeurs viennent de `get_filter_options`."
    ),
  propertyId: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe("Identifiant d'un bien : ses transactions seulement."),
  sellerId: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      "Identifiant du vendeur (l'employé qui a conclu) : le champ `seller.id` d'une transaction déjà lue. Pour chercher par nom, utiliser `search`."
    ),
  orderBy: z
    .enum(TRANSACTION_SORT_FIELDS)
    .optional()
    .describe(
      "Champ de tri : createdAt (création, défaut), total (prix final), status, keyNumber (n° de clé), invoiceNumber (n° de facture), property (nom du bien), client (nom du client) ou seller (nom du vendeur)."
    ),
  ...paginationFields,
}

export const mcpListTransactionsInputSchema = z.object({
  ...transactionFilterFields,
  clientId: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      "Identifiant d'un client : ses transactions seulement. Pour le dossier d'un client, préférer `list_client_transactions`."
    ),
})

export type McpListTransactionsInput = z.infer<
  typeof mcpListTransactionsInputSchema
>

export const mcpListClientTransactionsInputSchema = z.object({
  clientId: idField("du client").describe(
    "Identifiant du client dont on lit les locations et ventes (le champ `id` d'un client rendu par `list_clients` ou `get_client`)."
  ),
  ...transactionFilterFields,
})

export type McpListClientTransactionsInput = z.infer<
  typeof mcpListClientTransactionsInputSchema
>

// Les libellés de l'interface pour le statut du compte d'un employé.
export const MCP_EMPLOYEE_STATUS_LABELS = {
  active: "Actif",
  suspended: "Suspendu",
} as const satisfies Record<(typeof EMPLOYEE_STATUSES)[number], string>

export const mcpListEmployeesInputSchema = z.object({
  search: z
    .string()
    .max(CLIENT_SEARCH_MAX_LENGTH)
    .optional()
    .describe(
      "Mots à retrouver dans le prénom, le nom, le téléphone ou l'IBAN de l'employé (tous les mots, quel que soit l'ordre)."
    ),
  status: z
    .enum(EMPLOYEE_STATUSES)
    .optional()
    .describe(
      "active : comptes actifs ; suspended : comptes suspendus. Absent : tous."
    ),
  roleIds: z
    .array(z.string().trim().min(1))
    .min(1)
    .optional()
    .describe(
      "Identifiants des grades (rôles), l'un ou l'autre. Les valeurs viennent de `get_filter_options` (section `grades`)."
    ),
  zoneIds: z
    .array(z.string().trim().min(1))
    .min(1)
    .optional()
    .describe(
      "Identifiants des zones d'affectation (Nord, Sud…), l'une ou l'autre. Les valeurs viennent de `get_filter_options` (section `zones`)."
    ),
  sector: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      "Libellé exact d'un secteur de la fiche (texte libre, tel qu'il apparaît dans le champ `sectors` d'un employé)."
    ),
  orderBy: z
    .enum(EMPLOYEE_SORT_FIELDS)
    .optional()
    .describe(
      "Champ de tri : lastName (nom), firstName (prénom), createdAt (création, défaut) ou updatedAt (dernière modification)."
    ),
  ...paginationFields,
})

export type McpListEmployeesInput = z.infer<typeof mcpListEmployeesInputSchema>

export const mcpGetEmployeeInputSchema = z.object({
  id: idField("de l'employé"),
})

export type McpGetEmployeeInput = z.infer<typeof mcpGetEmployeeInputSchema>

// Un changement groupé par l'assistant ne dépasse pas ce qu'une page montre : l'utilisateur peut relire ce qui va changer.
export const MCP_STATUS_BATCH_MAX = MCP_PAGE_SIZE_MAX

const newStatusField = z
  .enum(TRANSACTION_STATUSES)
  .describe(
    "Nouveau statut : ongoing (En cours), terminated (Résilié), investigation (Perquisition), missing (Disparition), deceased (Décès)."
  )

export const mcpSetTransactionStatusInputSchema = z.object({
  id: idField("de la location ou de la vente"),
  status: newStatusField,
})

export type McpSetTransactionStatusInput = z.infer<
  typeof mcpSetTransactionStatusInputSchema
>

export const mcpSetManyTransactionsStatusInputSchema = z.object({
  ids: z
    .array(idField("d'une location ou d'une vente"))
    .min(1)
    .max(MCP_STATUS_BATCH_MAX)
    .describe(
      `Identifiants des locations et ventes à changer (champ \`id\` rendu par \`list_transactions\`), de 1 à ${MCP_STATUS_BATCH_MAX}.`
    ),
  status: newStatusField,
})

export type McpSetManyTransactionsStatusInput = z.infer<
  typeof mcpSetManyTransactionsStatusInputSchema
>

// `get_filter_options` ne prend aucun paramètre.
export const mcpGetFilterOptionsInputSchema = z.object({})

// Le jeton d'accès MCP qu'un employé génère pour lui-même (Mon profil › MCP), à coller dans un client MCP (en-tête
// `Authorization: Bearer …`). Un jeton ne se révoque pas un à un avant son expiration : l'archivage ou la suspension du compte
// (`AccountsServicesImpl.getCurrentUser`) et le retrait de `mcp:read` à son rôle (`McpServicesImpl.handle`) le coupent.
//
// Les durées proposées, en heures : 1 h, 8 h, 24 h, 30 jours (720), 6 mois (180 jours, 4 320) et 12 mois (365 jours, 8 760), puis « jamais ».
// « Jamais » vaut **10 ans** : un jeton sans `exp` est mal accepté par les bibliothèques de vérification, et 10 ans reste avant le
// 19 janvier 2038, où un horodatage sur 32 bits déborde.
export const MCP_TOKEN_NEVER_HOURS = 87_600
export const MCP_TOKEN_HOURS = [
  1,
  8,
  24,
  720,
  4_320,
  8_760,
  MCP_TOKEN_NEVER_HOURS,
] as const
export type McpTokenHours = (typeof MCP_TOKEN_HOURS)[number]
export const MCP_TOKEN_HOURS_DEFAULT = 8

export const createMcpTokenSchema = z.object({
  hours: z
    .literal(
      [...MCP_TOKEN_HOURS],
      "Choisissez une durée parmi celles proposées."
    )
    .default(MCP_TOKEN_HOURS_DEFAULT),
})

export type CreateMcpTokenDto = z.input<typeof createMcpTokenSchema>

// Ce que la route rend, une seule fois : le jeton, sa fin de validité et l'adresse du serveur MCP (la ressource à laquelle il est lié).
// Les dates arrivent en texte ISO quand le front lit l'API : `coerce` les relit en `Date`.
export const McpTokenSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.coerce.date(),
  url: z.url(),
})

export type McpToken = z.infer<typeof McpTokenSchema>
