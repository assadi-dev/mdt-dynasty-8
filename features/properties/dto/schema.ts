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
// Les zooms de la carte (tuiles atlas, zooms 1 à 5 : `GTA_MIN_ZOOM` / `GTA_MAX_ZOOM` de la carte).
export const PROPERTY_MAP_ZOOM_MIN = 1
export const PROPERTY_MAP_ZOOM_MAX = 5
// Le zoom de départ d'un repère seul (`GTA_POSITION_ZOOM` de la carte) : celui de `mapView` quand la
// carte n'a rien renvoyé.
export const PROPERTY_MAP_DEFAULT_ZOOM = 4

// Coffre de stockage : pas de coffre, sur demande (selon la négociation), ou avec coffre (capacité
// en kg définie).
export const PROPERTY_STORAGE_TYPES = ["none", "onRequest", "chest"] as const
// Mode de commercialisation : location (le loyer seul), vente (le prix de vente seul) ou les deux.
// Le prix d'un mode non choisi n'a pas de sens : il est enregistré à 0 (« non concerné »).
export const PROPERTY_COMMERCIAL_MODES = ["rental", "sale", "both"] as const

export type PropertyCommercialMode = (typeof PROPERTY_COMMERCIAL_MODES)[number]

// Le mode comprend-il un loyer ? un prix de vente ? (« les deux » : oui aux deux.) Le formulaire
// grise le champ du prix qui n'en fait pas partie.
export const hasRentalPrice = (mode: PropertyCommercialMode | undefined) =>
  mode !== "sale"
export const hasSellingPrice = (mode: PropertyCommercialMode | undefined) =>
  mode !== "rental"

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

const PRICE_POSITIVE = "Le prix doit être supérieur à 0."

// Un prix saisi : 0 est permis par le champ (c'est le « non concerné » enregistré), mais
// `checkConsistency` le refuse pour un prix que le mode demande.
const priceField = z
  .number("Saisissez un prix valide.")
  .int("Saisissez un prix valide.")
  .min(0, PRICE_POSITIVE)
  .max(PROPERTY_PRICE_MAX, "Prix trop élevé.")
  .nullable()

// Un prix enregistré : toujours un nombre, 0 quand le mode ne le concerne pas.
const storedPriceField = z.number().int().min(0).max(PROPERTY_PRICE_MAX)

// Une coordonnée du jeu, exactement ce que renvoie la carte (un clic, un centre) ou ce que l'agent
// tape : **jamais arrondie**.
const coordinateValue = z
  .number("Coordonnée invalide.")
  .min(-PROPERTY_COORDINATE_MAX, "Coordonnée hors de la carte.")
  .max(PROPERTY_COORDINATE_MAX, "Coordonnée hors de la carte.")

// Le centre de la vue : le tuple `[x, y]` que renvoie la carte (`onViewChange`).
const centerValue = z.tuple(
  [coordinateValue, coordinateValue],
  "Centre de la carte invalide."
)

const zoomValue = z
  .number("Zoom invalide.")
  .int("Zoom invalide.")
  .min(PROPERTY_MAP_ZOOM_MIN, "Zoom invalide.")
  .max(PROPERTY_MAP_ZOOM_MAX, "Zoom invalide.")

// Tout ce que dit la carte du bien, dans un seul objet (colonne `jsonb` `mapView`) :
// - `x`, `y` : le repère du bien, en coordonnées du jeu ;
// - `center` : le centre de la vue que l'agent a laissée à l'étape 2 (déplacée, zoomée), `[x, y]` ;
// - `zoom` : son zoom (entier, de 1 à 5).
// Le catalogue réaffiche la vue telle quelle. Les valeurs sont celles de la carte, sans arrondi.
// `null` (hors de ce schéma) : un bien sans repère.
export const PropertyMapViewSchema = z.object({
  x: coordinateValue,
  y: coordinateValue,
  center: centerValue,
  zoom: zoomValue,
})

export type PropertyMapView = z.output<typeof PropertyMapViewSchema>

const MAP_VIEW_BOTH_COORDINATES = "Renseignez les deux coordonnées."

// Ce que le formulaire tient pendant la saisie : chaque membre peut manquer (l'agent a tapé X et pas
// encore Y ; la carte n'a pas encore renvoyé sa vue). Une coordonnée sans l'autre est refusée sous
// celle qui manque.
const MapViewFormSchema = z
  .object({
    x: coordinateValue.nullish(),
    y: coordinateValue.nullish(),
    center: centerValue.nullish(),
    zoom: zoomValue.nullish(),
  })
  .superRefine((value, ctx) => {
    if ((value.x == null) !== (value.y == null)) {
      ctx.addIssue({
        code: "custom",
        path: [value.x == null ? "x" : "y"],
        message: MAP_VIEW_BOTH_COORDINATES,
      })
    }
  })

// Le champ du bien : en entrée l'état du formulaire (ou un `PropertyMapView` complet), en sortie un
// `PropertyMapView` complet ou `null`. Sans repère, rien n'est enregistré, même si la carte a rendu une
// vue ; avec un repère, une vue manquante est celle de départ de la carte (centrée sur le repère, zoom
// 4). Rejouer la sortie en entrée donne la même sortie.
const mapViewField = MapViewFormSchema.nullable().transform(
  (value): PropertyMapView | null => {
    if (!value || value.x == null || value.y == null) return null
    return {
      x: value.x,
      y: value.y,
      center: value.center ?? [value.x, value.y],
      zoom: value.zoom ?? PROPERTY_MAP_DEFAULT_ZOOM,
    }
  }
)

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
  mapView: mapViewField,
  // Étape 3 : commercialisation. Les prix demandés sont ceux du mode (`checkConsistency`) ; l'autre
  // est remis à 0. `null` n'est que l'état du champ numérique vide.
  commercialMode: z.enum(
    PROPERTY_COMMERCIAL_MODES,
    "Choisissez un mode de commercialisation."
  ),
  rentalPrice: priceField,
  sellingPrice: priceField,
  // Mise en ligne : le bien est visible dans le catalogue public.
  isOnline: z.boolean(),
  // Disponible : on peut l'acheter ou le louer. Désactivé, le bien reste visible dans le catalogue
  // (s'il est en ligne) mais ne peut être ni acheté ni loué.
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
  // Un prix que le mode demande : saisi, et supérieur à 0 (un négatif est déjà refusé par le champ).
  const requirePrice = (
    path: "rentalPrice" | "sellingPrice",
    price: number | null,
    absent: string
  ) => {
    if (price === null) missing(path, absent)
    else if (price === 0) missing(path, PRICE_POSITIVE)
  }
  if (hasRentalPrice(value.commercialMode)) {
    requirePrice(
      "rentalPrice",
      value.rentalPrice,
      "Saisissez le prix de location."
    )
  }
  if (hasSellingPrice(value.commercialMode)) {
    requirePrice(
      "sellingPrice",
      value.sellingPrice,
      "Saisissez le prix de vente."
    )
  }
}

// Le bien validé : les deux prix sont des nombres (0 = non concerné).
type NormalizedProperty = Omit<
  PropertyFields,
  "rentalPrice" | "sellingPrice"
> & {
  rentalPrice: number
  sellingPrice: number
}

// Ce que la validation garde : une capacité sans coffre, ou un prix hors du mode choisi, n'a pas de
// sens (le formulaire peut les garder en mémoire quand on change de choix) : la capacité est remise
// à `null`, le prix à 0.
function normalize(value: PropertyFields): NormalizedProperty {
  return {
    ...value,
    storageCapacity:
      value.storageType === "chest" ? value.storageCapacity : null,
    rentalPrice: hasRentalPrice(value.commercialMode)
      ? (value.rentalPrice ?? 0)
      : 0,
    sellingPrice: hasSellingPrice(value.commercialMode)
      ? (value.sellingPrice ?? 0)
      : 0,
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
    mapView: propertyFields.mapView.default(null),
    rentalPrice: propertyFields.rentalPrice.default(null),
    sellingPrice: propertyFields.sellingPrice.default(null),
    isOnline: propertyFields.isOnline.default(true),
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
  rentalPrice: storedPriceField,
  sellingPrice: storedPriceField,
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
