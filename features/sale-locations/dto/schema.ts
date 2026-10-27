import { z } from "zod"

import { paginatedSchema } from "@/core/params"
import { createCollectionQuerySchema } from "@/features/paginations/dto/schema"
import { PROPERTY_PRICE_MAX } from "@/features/properties/dto/schema"
import {
  TRANSACTION_COMMERCIAL_MODES,
  TRANSACTION_OPERATORS,
} from "@/features/transaction-types/dto/schema"

// « En cours » à la création, puis l'une des quatre issues de la V1 (cf.
// `maquette/decisions/bo-locations-ventes.md`). Mêmes valeurs que l'enum `sale_location_status`.
export const SALE_LOCATION_STATUSES = [
  "ongoing",
  "terminated",
  "search",
  "missing",
  "deceased",
] as const
export type SaleLocationStatus = (typeof SALE_LOCATION_STATUSES)[number]

export const SALE_LOCATION_KEY_COUNT_MAX = 99
export const SALE_LOCATION_KEY_NUMBER_MAX_LENGTH = 50
export const SALE_LOCATION_INVOICE_NUMBER_MAX_LENGTH = 50
// Plafond des taxes cochées pour une transaction : borne la taille de la requête et du JSON.
export const SALE_LOCATION_TAXES_MAX = 20
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_SALE_LOCATIONS_MAX = 100

// Colonnes sur lesquelles la liste se trie : `property`, `client` et `seller` trient par nom du bien, nom
// de famille du client et nom de famille du vendeur.
export const SALE_LOCATION_SORT_FIELDS = [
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
// `SaleLocationMarginJson` (`@/db/schemas`).
export const SaleLocationMarginSchema = z.object({
  name: z.string(),
  value: z.number().int(),
  operator: z.enum(TRANSACTION_OPERATORS),
})

export type SaleLocationMargin = z.infer<typeof SaleLocationMarginSchema>

// Une taxe cochée, figée : son nom et son taux entier. Même forme que `SaleLocationTaxJson`.
export const SaleLocationTaxSchema = z.object({
  name: z.string(),
  value: z.number().int(),
})

export type SaleLocationTax = z.infer<typeof SaleLocationTaxSchema>

// Location ou vente telle qu'elle circule dans l'app : ses liens sont des résumés lisibles (nom du
// client, du bien, du vendeur), lus même quand la fiche liée est supprimée en douce (l'historique reste
// lisible). Les dates arrivent en texte ISO quand le front lit l'API : `coerce` les relit en `Date`.
export const SaleLocationSchema = z.object({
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
    // Le nom de la catégorie du bien ; `null` sans catégorie.
    category: z.string().nullable(),
    // Le nom du type du bien (« Appartement », « Prestige Sud »…), lu même si le type est supprimé en douce.
    type: z.string(),
  }),
  seller: z.object({
    id: z.string(),
    firstName: z.string(),
    lastName: z.string(),
  }),
  transactionTypeId: z.string(),
  commercialMode: z.enum(TRANSACTION_COMMERCIAL_MODES),
  status: z.enum(SALE_LOCATION_STATUSES),
  keyCount: z.number().int(),
  keyNumber: z.string(),
  invoiceNumber: z.string().nullable(),
  basePrice: z.number().int(),
  margin: SaleLocationMarginSchema,
  taxes: z.array(SaleLocationTaxSchema),
  total: z.number().int(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type SaleLocation = z.infer<typeof SaleLocationSchema>

// Réponse de `GET /sale-locations` que le front valide.
export const SaleLocationCollectionSchema = paginatedSchema(SaleLocationSchema)

// Résultat de la suppression de plusieurs transactions, une par une : les ids traités, et pour chaque
// échec son id et sa raison (un message écrit pour l'utilisateur).
export const DeleteManySaleLocationsResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type DeleteManySaleLocationsResult = z.infer<
  typeof DeleteManySaleLocationsResultSchema
>

export const saleLocationIdSchema = z
  .string()
  .trim()
  .min(1, "Location ou vente introuvable.")

const referenceId = (message: string) =>
  z.string(message).trim().min(1, message)

// Le client dont on lit les transactions (`collectionsByClient`).
export const saleLocationClientIdSchema = referenceId("Client introuvable.")

// Sans valeurs par défaut : `updateSaleLocationSchema` en dérive, et un défaut y écraserait en base un
// champ que l'appelant n'a pas envoyé.
const editableFields = {
  status: z.enum(SALE_LOCATION_STATUSES, "Statut invalide."),
  keyCount: z
    .number("Saisissez le nombre de clés.")
    .int("Saisissez un nombre entier de clés.")
    .min(1, "Au moins une clé.")
    .max(
      SALE_LOCATION_KEY_COUNT_MAX,
      `Pas plus de ${SALE_LOCATION_KEY_COUNT_MAX} clés.`
    ),
  keyNumber: z
    .string("Saisissez le numéro de la clé.")
    .trim()
    .min(1, "Saisissez le numéro de la clé.")
    .max(
      SALE_LOCATION_KEY_NUMBER_MAX_LENGTH,
      `Trop long (${SALE_LOCATION_KEY_NUMBER_MAX_LENGTH} caractères au plus).`
    ),
  // Facultatif. `null` (ou un texte vide, que le service range en `null`) efface le numéro ; l'omettre le
  // laisse tel quel.
  invoiceNumber: z
    .string()
    .trim()
    .max(
      SALE_LOCATION_INVOICE_NUMBER_MAX_LENGTH,
      `Trop long (${SALE_LOCATION_INVOICE_NUMBER_MAX_LENGTH} caractères au plus).`
    )
    .nullable(),
}

// Ce que le formulaire envoie : les choix de l'employé, **jamais** le total, la marge ni le taux d'une taxe.
// Le service relit le client, le bien, le type et les taxes, puis recalcule tout (`priceBreakdown`).
//  - `basePrice` absent : le loyer ou le prix de vente du bien, selon le type ; présent : le prix négocié.
//  - `taxIds` : les taxes cochées (aucune par défaut) ; un identifiant coché deux fois ne compte qu'une fois.
//  - `status` absent : « En cours ».
// Le vendeur n'est pas un champ : c'est l'employé connecté.
export const createSaleLocationSchema = z.object({
  clientId: referenceId("Choisissez un client."),
  propertyId: referenceId("Choisissez un bien."),
  transactionTypeId: referenceId("Choisissez un type de transaction."),
  basePrice: z
    .number("Saisissez le prix de base.")
    .int("Saisissez un prix entier.")
    .min(1, "Le prix de base doit être d'au moins 1 $.")
    .max(PROPERTY_PRICE_MAX, "Prix trop élevé.")
    .optional(),
  taxIds: z
    .array(referenceId("Taxe introuvable."))
    .max(
      SALE_LOCATION_TAXES_MAX,
      `Pas plus de ${SALE_LOCATION_TAXES_MAX} taxes.`
    )
    .transform((ids) => [...new Set(ids)])
    .default([]),
  status: editableFields.status.default("ongoing"),
  keyCount: editableFields.keyCount,
  keyNumber: editableFields.keyNumber,
  invoiceNumber: editableFields.invoiceNumber.optional(),
})

export type CreateSaleLocationDto = z.input<typeof createSaleLocationSchema>
// La valeur validée (défauts appliqués : `taxIds` et `status` toujours présents), que le formulaire reçoit.
export type CreateSaleLocation = z.infer<typeof createSaleLocationSchema>

// Modification partielle : seuls le statut, les clés et la facture changent. Le client, le bien, le type, le
// prix, la marge et les taxes sont figés à la création (un prix faux se corrige en supprimant la
// transaction et en la refaisant). Au moins un champ est exigé.
export const updateSaleLocationSchema = z
  .object(editableFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdateSaleLocationDto = z.infer<typeof updateSaleLocationSchema>

// Recherche : chaque mot doit se retrouver dans le bien, le client (nom, téléphone), le vendeur, le numéro
// de clé ou la facture. Filtres : un par champ, absent = tous.
export const listSaleLocationsSchema = createCollectionQuerySchema({
  sortFields: SALE_LOCATION_SORT_FIELDS,
  defaultOrderBy: "createdAt",
  filters: {
    status: z.enum(SALE_LOCATION_STATUSES, "Statut invalide.").optional(),
    commercialMode: z
      .enum(TRANSACTION_COMMERCIAL_MODES, "Mode invalide.")
      .optional(),
    transactionTypeId: referenceId("Type de transaction invalide.").optional(),
    // La catégorie du bien (« Appartement »…), pas du type de transaction.
    categoryId: referenceId("Catégorie invalide.").optional(),
    // Le type du bien (`property_types` : « Appartement », « Garage »…), pas celui de la transaction.
    propertyTypeId: referenceId("Type de bien invalide.").optional(),
    clientId: referenceId("Client invalide.").optional(),
    propertyId: referenceId("Bien invalide.").optional(),
    sellerId: referenceId("Vendeur invalide.").optional(),
  },
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListSaleLocationsQuery` est la valeur validée,
// défauts appliqués, que les repositories reçoivent.
export type ListSaleLocationsDto = z.input<typeof listSaleLocationsSchema>
export type ListSaleLocationsQuery = z.infer<typeof listSaleLocationsSchema>

// Les paramètres de la liste des transactions d'un client : ceux de la liste, sans `clientId` (le client est
// celui qu'on demande).
export type ListClientSaleLocationsDto = Omit<ListSaleLocationsDto, "clientId">

// La sélection d'une action multiple : 1 à `DELETE_MANY_SALE_LOCATIONS_MAX` identifiants.
export const deleteManySaleLocationsSchema = z.object({
  ids: z
    .array(saleLocationIdSchema)
    .min(1, "Sélectionnez au moins une location ou vente.")
    .max(
      DELETE_MANY_SALE_LOCATIONS_MAX,
      `Pas plus de ${DELETE_MANY_SALE_LOCATIONS_MAX} locations ou ventes à la fois.`
    )
    // Un identifiant coché deux fois ne compte qu'une fois.
    .transform((ids) => [...new Set(ids)]),
})

export type DeleteManySaleLocationsDto = z.input<
  typeof deleteManySaleLocationsSchema
>
