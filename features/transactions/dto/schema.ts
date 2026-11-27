import { z } from "zod"

import { listParam, paginatedSchema } from "@/core/params"
import { createCollectionQuerySchema } from "@/features/paginations/dto/schema"
import { PROPERTY_PRICE_MAX } from "@/features/properties/dto/schema"
import { TAX_TYPES } from "@/features/taxes/dto/schema"
import {
  TRANSACTION_COMMERCIAL_MODES,
  TRANSACTION_OPERATORS,
} from "@/features/transaction-types/dto/schema"

// « En cours » à la création, puis l'une des quatre issues de la V1 (cf.
// `maquette/decisions/bo-locations-ventes.md`). Mêmes valeurs que l'enum `transaction_status`.
export const TRANSACTION_STATUSES = [
  "ongoing",
  "terminated",
  "investigation",
  "missing",
  "deceased",
] as const
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number]

export const TRANSACTION_KEY_COUNT_MAX = 99
export const TRANSACTION_KEY_NUMBER_MAX_LENGTH = 50
export const TRANSACTION_INVOICE_NUMBER_MAX_LENGTH = 50
// Plafond des taxes cochées pour une transaction : borne la taille de la requête et du JSON.
export const TRANSACTION_TAXES_MAX = 20
// Plafond d'une action multiple (suppression, changement de statut) : borne la taille de la requête SQL.
export const MANY_TRANSACTIONS_MAX = 100

// Colonnes sur lesquelles la liste se trie : `property`, `client` et `seller` trient par nom du bien, nom
// de famille du client et nom de famille du vendeur.
export const TRANSACTION_SORT_FIELDS = [
  "createdAt",
  "total",
  "status",
  "keyNumber",
  "invoiceNumber",
  "property",
  "client",
  "seller",
] as const

// La marge figée d'une transaction : le nom du type, son pourcentage entier et son sens. Même forme que
// `TransactionMarginJson` (`@/db/schemas`).
export const TransactionMarginSchema = z.object({
  name: z.string(),
  value: z.number().int(),
  operator: z.enum(TRANSACTION_OPERATORS),
})

export type TransactionMargin = z.infer<typeof TransactionMarginSchema>

// Une taxe cochée, figée : son nom, son type et sa valeur entière (un pourcentage, ou un montant en dollars pour
// une taxe fixe). Même forme que `TransactionTaxJson`, dont le `type` manque aux lignes d'avant les types de taxe :
// la lecture en fait un pourcentage.
export const TransactionTaxSchema = z.object({
  name: z.string(),
  type: z.enum(TAX_TYPES).default("percent"),
  value: z.number().int(),
})

export type TransactionTax = z.infer<typeof TransactionTaxSchema>

// Location ou vente telle qu'elle circule dans l'app : ses liens sont des résumés lisibles (nom du
// client, du bien, du vendeur), lus même quand la fiche liée est supprimée en douce (l'historique reste
// lisible). Les dates arrivent en texte ISO quand le front lit l'API : `coerce` les relit en `Date`.
export const TransactionSchema = z.object({
  id: z.string(),
  client: z.object({
    id: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    phone: z.string().nullable(),
  }),
  property: z.object({
    id: z.string(),
    name: z.string(),
    // Le nom de la catégorie du bien (obligatoire : tout bien en a une), lue même si la catégorie est supprimée en douce.
    category: z.string(),
    // Le nom du type du bien (« Appartement », « Prestige Sud »…), lu même si le type est supprimé en douce ; `null` pour
    // un bien sans type (facultatif).
    type: z.string().nullable(),
  }),
  seller: z.object({
    id: z.string(),
    firstName: z.string(),
    lastName: z.string(),
  }),
  transactionTypeId: z.string(),
  // Le secteur de la transaction : celui de sa **marge** (`transaction_types.zone_id`), lu à chaque lecture (il n'est pas
  // figé : déplacer la marge dans un autre secteur déplace aussi ses transactions). Son nom est lu même si le secteur ou la
  // marge sont supprimés en douce (l'historique reste lisible) ; `null` quand la marge n'a pas de secteur.
  zone: z.object({ id: z.string(), name: z.string() }).nullable(),
  commercialMode: z.enum(TRANSACTION_COMMERCIAL_MODES),
  status: z.enum(TRANSACTION_STATUSES),
  keyCount: z.number().int(),
  keyNumber: z.string(),
  invoiceNumber: z.string().nullable(),
  basePrice: z.number().int(),
  margin: TransactionMarginSchema,
  taxes: z.array(TransactionTaxSchema),
  total: z.number().int(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Transaction = z.infer<typeof TransactionSchema>

// Réponse de `GET /transactions` que le front valide.
export const TransactionCollectionSchema = paginatedSchema(TransactionSchema)

// Résultat d'une action sur plusieurs transactions (suppression, changement de statut), une par une : les ids
// traités, et pour chaque échec son id et sa raison (un message écrit pour l'utilisateur).
export const ManyTransactionsResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type ManyTransactionsResult = z.infer<
  typeof ManyTransactionsResultSchema
>

export const transactionIdSchema = z
  .string()
  .trim()
  .min(1, "Location ou vente introuvable.")

const referenceId = (message: string) =>
  z.string(message).trim().min(1, message)

// Le client dont on lit les transactions (`collectionsByClient`).
export const transactionClientIdSchema = referenceId("Client introuvable.")

const PRICE_MIN = "Le prix de base doit être d'au moins 1 $."

const basePriceAmount = z
  .number("Saisissez le prix de base.")
  .int("Saisissez un prix entier.")
  .max(PROPERTY_PRICE_MAX, "Prix trop élevé.")

// Sans valeurs par défaut : `updateTransactionSchema` en dérive, et un défaut y écraserait en base un
// champ que l'appelant n'a pas envoyé.
const transactionFields = {
  clientId: referenceId("Choisissez un client."),
  propertyId: referenceId("Choisissez un bien."),
  transactionTypeId: referenceId("Choisissez un type de transaction."),
  basePrice: basePriceAmount.min(1, PRICE_MIN),
  taxIds: z
    .array(referenceId("Taxe introuvable."))
    .max(TRANSACTION_TAXES_MAX, `Pas plus de ${TRANSACTION_TAXES_MAX} taxes.`)
    .transform((ids) => [...new Set(ids)]),
  status: z.enum(TRANSACTION_STATUSES, "Statut invalide."),
  keyCount: z
    .number("Saisissez le nombre de clés.")
    .int("Saisissez un nombre entier de clés.")
    .min(1, "Au moins une clé.")
    .max(
      TRANSACTION_KEY_COUNT_MAX,
      `Pas plus de ${TRANSACTION_KEY_COUNT_MAX} clés.`
    ),
  keyNumber: z
    .string("Saisissez le numéro de la clé.")
    .trim()
    .min(1, "Saisissez le numéro de la clé.")
    .max(
      TRANSACTION_KEY_NUMBER_MAX_LENGTH,
      `Trop long (${TRANSACTION_KEY_NUMBER_MAX_LENGTH} caractères au plus).`
    ),
  // Facultatif. `null` (ou un texte vide, que le service range en `null`) efface le numéro ; l'omettre le
  // laisse tel quel.
  invoiceNumber: z
    .string()
    .trim()
    .max(
      TRANSACTION_INVOICE_NUMBER_MAX_LENGTH,
      `Trop long (${TRANSACTION_INVOICE_NUMBER_MAX_LENGTH} caractères au plus).`
    )
    .nullable(),
}

// Ce que le formulaire envoie : les choix de l'employé, **jamais** le total, la marge ni le taux d'une taxe.
// Le service relit le client, le bien, le type et les taxes, puis recalcule tout (`priceBreakdown`).
//  - `basePrice` absent : le loyer ou le prix de vente du bien, selon le type ; présent : le prix négocié.
//  - `taxIds` : les taxes cochées (aucune par défaut) ; un identifiant coché deux fois ne compte qu'une fois.
//  - `status` absent : « En cours ».
// Le vendeur n'est pas un champ : c'est l'employé connecté.
export const createTransactionSchema = z.object({
  ...transactionFields,
  basePrice: transactionFields.basePrice.optional(),
  taxIds: transactionFields.taxIds.default([]),
  status: transactionFields.status.default("ongoing"),
  invoiceNumber: transactionFields.invoiceNumber.optional(),
})

export type CreateTransactionDto = z.input<typeof createTransactionSchema>
// La valeur validée (défauts appliqués : `taxIds` et `status` toujours présents), que le formulaire reçoit.
export type CreateTransaction = z.infer<typeof createTransactionSchema>

// Le formulaire de modification : les champs et les règles de l'ajout, à une exception près. Une transaction
// reprise de la V1 peut avoir un prix de base à 0 $ : il reste enregistrable tant qu'on n'y touche pas.
export function editTransactionFormSchema(recordedBasePrice: number) {
  return createTransactionSchema.extend({
    basePrice: basePriceAmount
      .refine((price) => price >= 1 || price === recordedBasePrice, PRICE_MIN)
      .optional(),
  })
}

// Modification partielle : seuls les champs envoyés changent, au moins un est exigé. Tout se corrige (client,
// bien, type, prix, taxes, statut, clés, facture) sauf le vendeur et la date. Le total, la marge et les taux ne
// se saisissent jamais : le serveur les relit et recalcule.
//  - Les taxes : `keptTaxes` reprend celles déjà figées sur la transaction qu'on garde, `taxIds` celles qu'on
//    ajoute, au taux d'aujourd'hui. Envoyer l'un des deux remplace la liste (l'autre absent : vide) ; aucun des
//    deux : les taxes ne bougent pas.
export const updateTransactionSchema = z
  .object({
    ...transactionFields,
    keptTaxes: z
      .array(TransactionTaxSchema)
      .max(
        TRANSACTION_TAXES_MAX,
        `Pas plus de ${TRANSACTION_TAXES_MAX} taxes.`
      ),
  })
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdateTransactionDto = z.infer<typeof updateTransactionSchema>

// Recherche : chaque mot doit se retrouver dans le bien, le client (nom, téléphone), le vendeur, le numéro
// de clé ou la facture. Filtres : un par champ, absent = tous.
export const listTransactionsSchema = createCollectionQuerySchema({
  sortFields: TRANSACTION_SORT_FIELDS,
  defaultOrderBy: "createdAt",
  filters: {
    // Les statuts (`statuses=ongoing,terminated` : l'un ou l'autre), un tableau ou un texte séparé par des virgules ; jamais
    // vide, chaque valeur est un statut connu.
    statuses: listParam("Statut invalide.")
      .pipe(z.array(z.enum(TRANSACTION_STATUSES, "Statut invalide.")))
      .optional(),
    commercialMode: z
      .enum(TRANSACTION_COMMERCIAL_MODES, "Mode invalide.")
      .optional(),
    // Les types de transaction (`transactionTypeIds=a,b` : l'un ou l'autre).
    transactionTypeIds: listParam("Type de transaction invalide.").optional(),
    // Les secteurs (des zones ; `zoneIds=a,b` : l'un ou l'autre) : celui de la marge (type de transaction) de la
    // transaction. Une marge est définie par secteur, on retrouve donc les transactions d'un secteur par leur marge.
    // `none` parmi eux (`TRANSACTION_TYPE_NO_ZONE`, comme la liste des marges) garde aussi celles dont la marge n'a pas
    // de secteur.
    zoneIds: listParam("Secteur invalide.").optional(),
    // La catégorie du bien (« Appartement »…), pas du type de transaction.
    categoryId: referenceId("Catégorie invalide.").optional(),
    // Le type du bien (`property_types` : « Appartement », « Garage »…), pas celui de la transaction.
    propertyTypeId: referenceId("Type de bien invalide.").optional(),
    clientId: referenceId("Client invalide.").optional(),
    propertyId: referenceId("Bien invalide.").optional(),
    sellerId: referenceId("Vendeur invalide.").optional(),
  },
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListTransactionsQuery` est la valeur validée,
// défauts appliqués, que les repositories reçoivent.
export type ListTransactionsDto = z.input<typeof listTransactionsSchema>
export type ListTransactionsQuery = z.infer<typeof listTransactionsSchema>

// Les paramètres de la liste des transactions d'un client : ceux de la liste, sans `clientId` (le client est
// celui qu'on demande).
export type ListClientTransactionsDto = Omit<ListTransactionsDto, "clientId">

// La sélection d'une action multiple : 1 à `MANY_TRANSACTIONS_MAX` identifiants.
const manyTransactionIdsSchema = z
  .array(transactionIdSchema)
  .min(1, "Sélectionnez au moins une location ou vente.")
  .max(
    MANY_TRANSACTIONS_MAX,
    `Pas plus de ${MANY_TRANSACTIONS_MAX} locations ou ventes à la fois.`
  )
  // Un identifiant coché deux fois ne compte qu'une fois.
  .transform((ids) => [...new Set(ids)])

export const deleteManyTransactionsSchema = z.object({
  ids: manyTransactionIdsSchema,
})

export type DeleteManyTransactionsDto = z.input<
  typeof deleteManyTransactionsSchema
>

// Donner le même statut à plusieurs transactions.
export const setStatusManyTransactionsSchema = z.object({
  ids: manyTransactionIdsSchema,
  status: transactionFields.status,
})

export type SetStatusManyTransactionsDto = z.input<
  typeof setStatusManyTransactionsSchema
>
