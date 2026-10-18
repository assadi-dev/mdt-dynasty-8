import { z } from "zod"

export const PROPERTY_NAME_MAX_LENGTH = 100
// « Accroche » : la phrase courte qui résume le bien. C'est la colonne `resume` de la V1, dont la
// règle passe de 250 à 50 caractères (maquette « BO Ajouter un bien V4 », étape 1).
export const PROPERTY_SUMMARY_MAX_LENGTH = 50
export const PROPERTY_ADDRESS_MAX_LENGTH = 150
export const PROPERTY_DESCRIPTION_MAX_LENGTH = 2000
// Prix maximal en dollars : borne la colonne `integer` de la future table.
export const PROPERTY_PRICE_MAX = 2_000_000_000
// Capacité maximale du coffre, en kg.
export const PROPERTY_STORAGE_CAPACITY_MAX = 1_000_000
// Les coordonnées de jeu tiennent largement dans cette plage (la carte est bien plus petite).
export const PROPERTY_COORDINATE_MAX = 10_000
// Une coordonnée est un nombre décimal (future colonne `double precision`, comme
// `transaction_types.value`), gardé au centimètre : deux décimales, comme les affiche le jeu.
export const PROPERTY_COORDINATE_DECIMALS = 2

// Coffre de stockage : pas de coffre, sur demande (selon la négociation), ou avec coffre (capacité
// en kg définie).
export const PROPERTY_STORAGE_TYPES = ["none", "onRequest", "chest"] as const
// Mode de commercialisation : les prix saisis sont ceux du mode (location : le loyer, vente : le
// prix de vente, les deux : les deux).
export const PROPERTY_COMMERCIAL_MODES = ["rental", "sale", "both"] as const

// Une photo du bien. En simulation, `url` est une adresse locale du navigateur ; avec le stockage,
// ce sera une clé de la table `medias` (`decisions/medias.md`). La première photo est la couverture.
export const PropertyPhotoSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
})

export type PropertyPhoto = z.infer<typeof PropertyPhotoSchema>

function textField(missing: string, max: number) {
  return z
    .string()
    .trim()
    .min(1, missing)
    .max(max, `Trop long (${max} caractères au plus).`)
}

const priceField = z
  .number("Saisissez un prix valide.")
  .int("Saisissez un prix valide.")
  .min(1, "Le prix doit être supérieur à 0.")
  .max(PROPERTY_PRICE_MAX, "Prix trop élevé.")
  .nullable()

const COORDINATE_FACTOR = 10 ** PROPERTY_COORDINATE_DECIMALS

// Arrondie à deux décimales : un clic sur la carte en donne bien plus.
export function roundCoordinate(value: number) {
  return Math.round(value * COORDINATE_FACTOR) / COORDINATE_FACTOR
}

const coordinateField = z
  .number("Coordonnée invalide.")
  .min(-PROPERTY_COORDINATE_MAX, "Coordonnée hors de la carte.")
  .max(PROPERTY_COORDINATE_MAX, "Coordonnée hors de la carte.")
  .transform(roundCoordinate)
  .nullable()

// Sans valeurs par défaut : `updatePropertySchema` en dérive, et un défaut y écraserait en base un
// champ que l'appelant n'a pas envoyé. Un champ « nombre » vide est `null` (le champ numérique du
// formulaire rend `null`, jamais du texte).
const propertyFields = {
  // Étape 1 : le bien.
  name: textField("Saisissez le nom du bien.", PROPERTY_NAME_MAX_LENGTH),
  typeId: z.string().trim().min(1, "Choisissez un type de propriété."),
  // Une catégorie de bien (`property_categories`), obligatoire. Absente de la maquette, ajoutée à la
  // demande (`decisions/biens.md`).
  categoryId: z.string().trim().min(1, "Choisissez une catégorie."),
  summary: textField(
    "Saisissez l'accroche du bien.",
    PROPERTY_SUMMARY_MAX_LENGTH
  ),
  isFurnished: z.boolean(),
  storageType: z.enum(PROPERTY_STORAGE_TYPES, "Choisissez un type de coffre."),
  storageCapacity: z
    .number("Indiquez la capacité du coffre.")
    .int("Indiquez la capacité du coffre.")
    .min(1, "La capacité doit être supérieure à 0.")
    .max(PROPERTY_STORAGE_CAPACITY_MAX, "Capacité trop élevée.")
    .nullable(),
  description: z
    .string()
    .trim()
    .max(
      PROPERTY_DESCRIPTION_MAX_LENGTH,
      `Trop long (${PROPERTY_DESCRIPTION_MAX_LENGTH} caractères au plus).`
    ),
  // Étape 2 : adresse et localisation.
  address: textField(
    "Saisissez l'adresse du bien.",
    PROPERTY_ADDRESS_MAX_LENGTH
  ),
  x: coordinateField,
  y: coordinateField,
  // Étape 3 : commercialisation.
  commercialMode: z.enum(
    PROPERTY_COMMERCIAL_MODES,
    "Choisissez un mode de commercialisation."
  ),
  rentalPrice: priceField,
  sellingPrice: priceField,
  isAvailable: z.boolean(),
  // Étape 4 : photos.
  photos: z.array(PropertyPhotoSchema).min(1, "Ajoutez au moins une photo."),
}

type PropertyFields = {
  [K in keyof typeof propertyFields]: z.output<(typeof propertyFields)[K]>
}

// Les règles qui lient plusieurs champs. Le champ qui manque porte l'erreur, pour qu'elle
// s'affiche sous lui.
function checkConsistency(value: PropertyFields, ctx: z.RefinementCtx) {
  const missing = (path: keyof PropertyFields, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message })

  if (value.storageType === "chest" && value.storageCapacity === null) {
    missing("storageCapacity", "Indiquez la capacité du coffre.")
  }
  const hasRental = value.commercialMode !== "sale"
  const hasSale = value.commercialMode !== "rental"
  if (hasRental && value.rentalPrice === null) {
    missing("rentalPrice", "Saisissez le prix de location.")
  }
  if (hasSale && value.sellingPrice === null) {
    missing("sellingPrice", "Saisissez le prix de vente.")
  }
  // Une position se donne en entier : l'un sans l'autre ne place rien sur la carte.
  if ((value.x === null) !== (value.y === null)) {
    missing(value.x === null ? "x" : "y", "Renseignez les deux coordonnées.")
  }
}

// Ce que la validation garde : une capacité sans coffre, ou un prix hors du mode choisi, n'a pas de
// sens (le formulaire peut les garder en mémoire quand on change de choix) : ils sont remis à `null`.
function normalize(value: PropertyFields): PropertyFields {
  return {
    ...value,
    storageCapacity:
      value.storageType === "chest" ? value.storageCapacity : null,
    rentalPrice: value.commercialMode === "sale" ? null : value.rentalPrice,
    sellingPrice: value.commercialMode === "rental" ? null : value.sellingPrice,
  }
}

// Le formulaire de l'éditeur (quatre étapes) reprend ce schéma. Les champs facultatifs peuvent
// manquer ; `CreatePropertyDto` est ce que l'appelant fournit, la valeur validée les a tous.
export const createPropertySchema = z
  .object({
    ...propertyFields,
    description: propertyFields.description.default(""),
    isFurnished: propertyFields.isFurnished.default(false),
    storageType: propertyFields.storageType.default("none"),
    storageCapacity: propertyFields.storageCapacity.default(null),
    x: propertyFields.x.default(null),
    y: propertyFields.y.default(null),
    rentalPrice: propertyFields.rentalPrice.default(null),
    sellingPrice: propertyFields.sellingPrice.default(null),
    isAvailable: propertyFields.isAvailable.default(true),
  })
  .superRefine(checkConsistency)
  .transform(normalize)

export type CreatePropertyDto = z.input<typeof createPropertySchema>
// La valeur validée : tous les champs présents, normalisés.
export type CreateProperty = z.output<typeof createPropertySchema>

// Bien tel qu'il circule dans l'app. Seuls les DTO d'entrée ont leur validation pour l'instant :
// la table, les repositories et le service viennent après l'éditeur (cf. `decisions/biens.md`).
// Les dates arrivent en texte ISO quand le front lit l'API : `coerce` les relit en `Date`.
export const PropertySchema = z.object({
  id: z.string(),
  ...propertyFields,
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Property = z.infer<typeof PropertySchema>

export const propertyIdSchema = z.string().trim().min(1, "Bien introuvable.")

// Modification partielle : seuls les champs envoyés changent. Au moins un est exigé. Les règles
// qui lient plusieurs champs se revérifient sur le bien entier, une fois la modification
// appliquée (le service, ou le mock, repasse par `createPropertySchema`).
export const updatePropertySchema = z
  .object(propertyFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdatePropertyDto = z.input<typeof updatePropertySchema>
export type UpdateProperty = z.output<typeof updatePropertySchema>
