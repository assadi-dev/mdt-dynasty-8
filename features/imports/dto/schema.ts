import { z } from "zod"

import { createdAtSchema } from "@/core/dates"
import { CLIENT_GENDERS } from "@/features/clients/dto/schema"
import {
  PROPERTY_ADDRESS_MAX_LENGTH,
  PROPERTY_CHEST_CAPACITY_MAX,
  PROPERTY_CHEST_TYPES,
  PROPERTY_COMMERCIAL_MODES,
  PROPERTY_NAME_MAX_LENGTH,
  PROPERTY_PRICE_MAX,
  PROPERTY_TAGLINE_MAX_LENGTH,
} from "@/features/properties/dto/schema"
import {
  PROPERTY_PHOTO_MIME_TYPES,
  PROPERTY_PHOTOS_MAX,
} from "@/features/property-photos/dto/schema"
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
const importTransactionPropertySchema = z.object({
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
  property: importTransactionPropertySchema,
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
//  - `existing` : une transaction du même client, bien, type et jour de création existe déjà, elle n'est pas réécrite (relancer
//    la reprise ne double donc pas l'historique) ; seule sa ligne du journal d'audit est posée ou remise à jour ;
//  - `ready` : essai à blanc, elle serait écrite.
// `clientCreated` / `sellerCreated` : la fiche a été créée (ou le serait) pour elle ; `warnings` : ce qui a été corrigé.
// `audit` : sa ligne du journal d'audit (« Vente ajoutée » / « Location ajoutée », de son vendeur, à sa date de création) — `created`
// elle manquait, `updated` elle existait et a été réécrite ; `null` quand rien n'est écrit (essai à blanc).
export type ImportTransactionResult = {
  status: "created" | "existing" | "ready"
  transactionId: string | null
  clientCreated: boolean
  sellerCreated: boolean
  audit: "created" | "updated" | null
  warnings: string[]
}

// ── Biens ────────────────────────────────────────────────────────────────────────────────────────────────────────────

// Un bien tel que l'export de la V1 l'a écrit (`property.json` du dossier des biens de l'outil d'import) : les valeurs de la ligne
// `properties`, la description **telle quelle en document TipTap** (l'API ordinaire n'échange que du Markdown, qui perdrait la mise
// en forme de la V1), la catégorie par son **nom** (les identifiants de la V2 se résolvent ici) et les dates de la V1.
const tipTapDocSchema = z
  .object({
    type: z.literal("doc", {
      error: "La description n'est pas un document TipTap.",
    }),
    content: z.array(z.record(z.string(), z.unknown())).optional(),
  })
  .loose()

const importPropertyValuesSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Le bien n'a pas de nom.")
      .max(PROPERTY_NAME_MAX_LENGTH, "Nom du bien trop long."),
    tagline: z
      .string()
      .trim()
      .min(1, "Le bien n'a pas d'accroche.")
      .max(PROPERTY_TAGLINE_MAX_LENGTH, "Accroche trop longue."),
    description: tipTapDocSchema,
    categoryName: z.string().trim().min(1, "Le bien n'a pas de catégorie."),
    // Le type de propriété : la V1 n'en a pas (`null`). Un nom est cherché parmi les types de la V2.
    typeName: z.string().trim().min(1).nullable(),
    isFurnished: z.boolean(),
    chestType: z.enum(PROPERTY_CHEST_TYPES, "Type de coffre invalide."),
    chestCapacity: z
      .number("Capacité du coffre invalide.")
      .int("Capacité du coffre invalide.")
      .min(0, "Capacité du coffre invalide.")
      .max(PROPERTY_CHEST_CAPACITY_MAX, "Capacité du coffre trop élevée."),
    address: z
      .string()
      .trim()
      .max(PROPERTY_ADDRESS_MAX_LENGTH, "Adresse trop longue.")
      .nullable(),
    // Le repère sur la carte n'existe pas dans la V1 : un export qui en porterait un est refusé plutôt que perdu en silence.
    mapView: z.null({
      error: "Le repère sur la carte n'est pas repris par la reprise.",
    }),
    commercialMode: z.enum(
      PROPERTY_COMMERCIAL_MODES,
      "Mode de commercialisation invalide."
    ),
    rentalPrice: nonNegativePrice,
    salePrice: nonNegativePrice,
    isOnline: z.boolean(),
    isAvailable: z.boolean(),
    createdAt: createdAtSchema,
    updatedAt: createdAtSchema,
  })
  .superRefine((property, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: "custom", message })
    // Les contraintes de la table `properties` (`properties_chest_capacity_check`, `properties_commercial_prices_check`).
    if ((property.chestType === "chest") !== property.chestCapacity > 0) {
      issue(
        "La capacité du coffre doit être positive avec un coffre, et nulle sans."
      )
    }
    const rental = property.rentalPrice > 0
    const sale = property.salePrice > 0
    if (
      (property.commercialMode === "rental" && !(rental && !sale)) ||
      (property.commercialMode === "sale" && !(sale && !rental)) ||
      (property.commercialMode === "both" && !(rental && sale))
    ) {
      issue("Les prix ne correspondent pas au mode de commercialisation.")
    }
  })

// Une photo du dossier d'export : de quoi **reconnaître** les photos déjà en base (nom d'origine et taille), sans les envoyer.
const importPropertyPhotoSchema = z.object({
  originalName: z.string().trim().min(1, "Photo sans nom."),
  size: z.number().int().positive("Taille de photo invalide."),
  mimetype: z.enum(PROPERTY_PHOTO_MIME_TYPES, "Format de photo non accepté."),
  extension: z.string().trim().min(1),
})

export const importPropertySchema = z
  .object({
    property: importPropertyValuesSchema,
    // Les photos du bien, dans l'ordre (la première est la couverture) : au moins une, la V2 l'exige.
    photos: z
      .array(importPropertyPhotoSchema)
      .min(1, "Le bien n'a aucune photo : la V2 en exige une.")
      .max(PROPERTY_PHOTOS_MAX, `Pas plus de ${PROPERTY_PHOTOS_MAX} photos.`),
    // Les médias que l'envoi des fichiers a créés (`POST /api/v1/upload/pictures`), dans le même ordre que `photos`. Absents au
    // premier appel : le service dit alors si les photos sont à envoyer (`photos-required`).
    mediaIds: z.array(z.string().trim().min(1)).nullable().default(null),
    // Vrai : tout est résolu et comparé, rien n'est écrit.
    dryRun: z.boolean().default(false),
  })
  .refine(
    (dto) => dto.mediaIds === null || dto.mediaIds.length === dto.photos.length,
    {
      error: "Autant de médias que de photos étaient attendus.",
      path: ["mediaIds"],
    }
  )

export type ImportPropertyDto = z.input<typeof importPropertySchema>
export type ImportProperty = z.infer<typeof importPropertySchema>

// Ce que la reprise d'un bien rend :
//  - `created` : le bien n'existait pas (aucun bien de ce nom), il est écrit avec ses photos ;
//  - `updated` : un bien de ce nom existait, ses champs qui diffèrent (et ses photos si elles diffèrent) sont mis à jour ;
//  - `unchanged` : un bien de ce nom existe déjà et correspond à l'export (champs et photos), rien n'est écrit ;
//  - `photos-required` : rien n'est écrit, les photos sont à envoyer puis la demande à renvoyer avec `mediaIds` (nouveau bien, ou
//    photos qui ne sont pas celles du bien) ;
//  - `ready` : essai à blanc (`dryRun`), ce que `action` dit serait fait.
// `changes` : les champs mis à jour (ou qui le seraient) ; `photosChanged` : les photos diffèrent de celles du bien.
// `audit` : la ligne « Bien ajouté » du journal d'audit — de la session qui lance la reprise, à la date de création du bien (celle de la
// V1) : `created` elle manquait, `updated` elle existait et a été réécrite ; `null` quand rien n'est écrit (essai à blanc, photos à
// envoyer d'abord) et pour un bien qui n'est pas un bien repris (créé dans l'application, sous le même nom : sa ligne est la sienne).
export type ImportPropertyResult = {
  status: "created" | "updated" | "unchanged" | "photos-required" | "ready"
  action: "create" | "update" | "none"
  propertyId: string | null
  changes: string[]
  photosChanged: boolean
  audit: "created" | "updated" | null
  warnings: string[]
}
