import { z } from "zod"

import { createdAtSchema } from "@/core/dates"
import { CLIENT_GENDERS } from "@/features/clients/dto/schema"
import { PROPERTY_PRICE_MAX } from "@/features/properties/dto/schema"
import { TRANSACTION_TAXES_MAX } from "@/features/transactions/dto/schema"

// Reprise des données de la V1 : le DTO garde le **vocabulaire de la V1** (statut `cancelled`, service
// « Location LS », prix `selling_price` / `unit_price`, taxe `rate`). Les règles V1 → V2 vivent toutes dans
// `services.ts`, jamais dans l'appelant : l'outil d'import lit le dump et envoie, rien de plus.
// Les dates sont des textes ISO 8601 (`createdAtSchema` : ni futur ni avant 2000), la V1 n'ayant pas de fuseau elles
// sont lues comme de l'UTC par l'appelant.

// Les statuts de la table `transactions` de la V1.
export const V1_TRANSACTION_STATUSES = [
  "ongoing",
  "cancelled",
  "investigation",
  "disappearance",
  "death",
] as const
export type V1TransactionStatus = (typeof V1_TRANSACTION_STATUSES)[number]

// Rien n'est trop long pour être refusé ici : la V2 tronque ou signale (avertissement) plutôt que de perdre une ligne
// de l'historique. Seul le plafond du corps (la taille d'une requête) borne les textes.
const BODY_TEXT_MAX = 200

const personName = z.string().trim().max(BODY_TEXT_MAX)

// Le client est retrouvé par son **identité** (prénom, nom, date de création de la V1) : la reprise n'a pas de
// traçabilité des identifiants. Un des deux noms peut être vide (une entreprise saisie dans un seul champ) : la V2
// le range sous « Entreprise » et crée le client si la fiche n'existe pas.
const importClientSchema = z
  .object({
    firstName: personName,
    lastName: personName,
    gender: z.enum(CLIENT_GENDERS, "Genre du client invalide."),
    createdAt: createdAtSchema,
  })
  .refine((client) => client.firstName !== "" || client.lastName !== "", {
    error: "Le client n'a ni prénom ni nom.",
  })

// Le bien est retrouvé par son nom de la V1 (bien et variante, la V2 en compose le nom) et la date de création de la
// variante : une variante active d'un bien actif = un bien de la V2 (`decisions/reprise-des-biens-v1.md`).
const importPropertySchema = z.object({
  name: z.string().trim().min(1, "Le bien n'a pas de nom.").max(BODY_TEXT_MAX),
  variantName: z.string().trim().max(BODY_TEXT_MAX).nullable(),
  createdAt: createdAtSchema,
})

// Le vendeur est retrouvé par son identité parmi **toutes** les fiches, archivées comprises. Absent et supprimé dans la V1
// (`deletedAt`), il est créé archivé, sans compte : son nom reste sur l'historique. Absent et actif, c'est un refus
// (les employés se reprennent d'abord).
const importSellerSchema = z.object({
  firstName: personName.min(1, "Le vendeur n'a pas de prénom."),
  lastName: personName.min(1, "Le vendeur n'a pas de nom."),
  gender: z.enum(CLIENT_GENDERS, "Genre du vendeur invalide."),
  createdAt: createdAtSchema,
  deletedAt: createdAtSchema.nullable(),
})

const nonNegativePrice = z
  .number("Prix invalide.")
  .int("Prix invalide.")
  .min(0, "Prix invalide.")
  .max(PROPERTY_PRICE_MAX, "Prix trop élevé.")

// Une taxe de la V1 : son **montant en dollars** (`rate`, ajouté tel quel au prix), pas un pourcentage.
const importTaxSchema = z.object({
  name: z.string().trim().min(1, "Taxe sans nom.").max(BODY_TEXT_MAX),
  rate: nonNegativePrice,
})

export const importTransactionSchema = z.object({
  client: importClientSchema,
  property: importPropertySchema,
  seller: importSellerSchema,
  // `property_service` : le nom du type de transaction (la marge) de la V2 (« Location LS », « Ventes Blaine County »).
  service: z.string().trim().min(1, "Service inconnu.").max(BODY_TEXT_MAX),
  status: z.enum(V1_TRANSACTION_STATUSES, "Statut invalide."),
  // `selling_price` : le total final, taxes comprises.
  sellingPrice: nonNegativePrice,
  // `unit_price` : le prix avant taxes quand la transaction en a, sinon 0.
  unitPrice: nonNegativePrice,
  taxes: z
    .array(importTaxSchema)
    .max(TRANSACTION_TAXES_MAX, `Pas plus de ${TRANSACTION_TAXES_MAX} taxes.`),
  keyQuantity: z
    .number("Nombre de clés invalide.")
    .int("Nombre de clés invalide."),
  keyNumber: z.string().trim().max(BODY_TEXT_MAX),
  invoice: z.string().trim().max(BODY_TEXT_MAX).nullable(),
  createdAt: createdAtSchema,
  updatedAt: createdAtSchema,
  // Vrai : tout est résolu et vérifié, rien n'est écrit (`status: "ready"`).
  dryRun: z.boolean().default(false),
})

export type ImportTransactionDto = z.input<typeof importTransactionSchema>
export type ImportTransaction = z.infer<typeof importTransactionSchema>

// Ce que la reprise d'une transaction rend :
//  - `created` : écrite ;
//  - `existing` : une transaction du même client, bien, type et jour de création existe déjà, rien n'est écrit
//    (relancer la reprise ne double donc pas l'historique) ;
//  - `ready` : essai à blanc, elle serait écrite.
// `clientCreated` / `sellerCreated` : la fiche a été créée (ou le serait) pour elle ; `warnings` : ce qui a été corrigé.
export type ImportTransactionResult = {
  status: "created" | "existing" | "ready"
  transactionId: string | null
  clientCreated: boolean
  sellerCreated: boolean
  warnings: string[]
}
