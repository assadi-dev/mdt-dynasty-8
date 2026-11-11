import { z } from "zod"

import {
  booleanParam,
  DEFAULT_ORDER_BY,
  paginatedSchema,
  paginationSchema,
} from "@/core/params"
import {
  PropertyPhotoInputSchema,
  PropertyPhotoSchema,
} from "@/features/property-photos/dto/schema"

export const PROPERTY_NAME_MAX_LENGTH = 100
// « Accroche » : la phrase courte qui résume le bien. C'est la colonne `resume` de la V1, dont la
// règle passe de 250 à 50 caractères (maquette « BO Ajouter un bien V4 », étape 1).
export const PROPERTY_TAGLINE_MAX_LENGTH = 50
export const PROPERTY_ADDRESS_MAX_LENGTH = 150
export const PROPERTY_DESCRIPTION_MAX_LENGTH = 2000
export const PROPERTY_SEARCH_MAX_LENGTH = 100
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_PROPERTIES_MAX = 100

// Colonnes sur lesquelles la liste se trie.
export const PROPERTY_SORT_FIELDS = [
  "name",
  "rentalPrice",
  "salePrice",
  "createdAt",
  "updatedAt",
] as const
// Prix maximal en dollars : borne la colonne `integer` de la future table.
export const PROPERTY_PRICE_MAX = 2_000_000_000
// Capacité maximale du coffre, en kg.
export const PROPERTY_CHEST_CAPACITY_MAX = 1_000_000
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
export const PROPERTY_CHEST_TYPES = ["none", "onRequest", "chest"] as const
// Mode de commercialisation : location (le loyer seul), vente (le prix de vente seul) ou les deux.
// Le prix d'un mode non choisi n'a pas de sens : il est enregistré à 0 (« non concerné »).
export const PROPERTY_COMMERCIAL_MODES = ["rental", "sale", "both"] as const

export type PropertyCommercialMode = (typeof PROPERTY_COMMERCIAL_MODES)[number]

// Le mode comprend-il un loyer ? un prix de vente ? (« les deux » : oui aux deux.) Le formulaire
// grise le champ du prix qui n'en fait pas partie.
export const hasRentalPrice = (mode: PropertyCommercialMode | undefined) =>
  mode !== "sale"
export const hasSalePrice = (mode: PropertyCommercialMode | undefined) =>
  mode !== "rental"

// Le type de propriété et l'adresse sont facultatifs : un champ vide du formulaire est `""` (ou `null`), et un bien qui n'en
// a pas l'enregistre à `null`. Ce n'est pas un champ « optionnel » de Zod (`undefined` ne passe pas par la
// transformation) : en modification partielle, un champ absent de la requête reste tel quel, alors que `null` ou `""` le
// retire. À la création, absent = `null` (`.default(null)`, plus bas).
const optionalTextField = (max?: number) =>
  z
    .union([
      max === undefined
        ? z.string().trim()
        : z.string().trim().max(max, `Trop long (${max} caractères au plus).`),
      z.null(),
    ])
    .transform((value) => value || null)

function textField(missing: string, max: number) {
  return z
    .string()
    .trim()
    .min(1, missing)
    .max(max, `Trop long (${max} caractères au plus).`)
}

const PRICE_POSITIVE = "Le prix doit être supérieur à 0."
const CAPACITY_POSITIVE = "La capacité doit être supérieure à 0."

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

// Une capacité de coffre enregistrée : toujours un nombre, 0 sans coffre ou « sur demande ».
const storedChestCapacityField = z
  .number()
  .int()
  .min(0)
  .max(PROPERTY_CHEST_CAPACITY_MAX)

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

// Les champs d'une ligne `properties`. Les photos n'en font pas partie : elles ont leur feature
// (`property-photos`), la création les reçoit à part (`createPropertySchema`).
// Sans valeurs par défaut : `updatePropertySchema` en dérive, et un défaut y écraserait en base un
// champ que l'appelant n'a pas envoyé. Un champ « nombre » vide est `null` (le champ numérique du
// formulaire rend `null`, jamais du texte).
const propertyFields = {
  // Étape 1 : le bien.
  name: textField("Saisissez le nom du bien.", PROPERTY_NAME_MAX_LENGTH),
  // Un type de propriété (`property_types`), facultatif.
  typeId: optionalTextField(),
  // Une catégorie de bien (`property_categories`), **obligatoire** : la galerie du catalogue range les biens par catégorie
  // (`decisions/biens.md`).
  categoryId: z.string().trim().min(1, "Choisissez une catégorie de bien."),
  tagline: textField(
    "Saisissez l'accroche du bien.",
    PROPERTY_TAGLINE_MAX_LENGTH
  ),
  isFurnished: z.boolean(),
  chestType: z.enum(PROPERTY_CHEST_TYPES, "Choisissez un type de coffre."),
  // 0 est permis par le champ (c'est la capacité enregistrée sans coffre, que la sortie du schéma
  // rejoue en entrée) ; `checkConsistency` le refuse pour « avec coffre ».
  chestCapacity: z
    .number("Indiquez la capacité du coffre.")
    .int("Indiquez la capacité du coffre.")
    .min(0, CAPACITY_POSITIVE)
    .max(PROPERTY_CHEST_CAPACITY_MAX, "Capacité trop élevée.")
    .nullable(),
  description: z
    .string()
    .trim()
    .max(
      PROPERTY_DESCRIPTION_MAX_LENGTH,
      `Trop long (${PROPERTY_DESCRIPTION_MAX_LENGTH} caractères au plus).`
    ),
  // Étape 2 : adresse et localisation. L'adresse est facultative.
  address: optionalTextField(PROPERTY_ADDRESS_MAX_LENGTH),
  mapView: mapViewField,
  // Étape 3 : commercialisation. Les prix demandés sont ceux du mode (`checkConsistency`) ; l'autre
  // est remis à 0. `null` n'est que l'état du champ numérique vide.
  commercialMode: z.enum(
    PROPERTY_COMMERCIAL_MODES,
    "Choisissez un mode de commercialisation."
  ),
  rentalPrice: priceField,
  salePrice: priceField,
  // Mise en ligne : le bien est visible dans le catalogue public.
  isOnline: z.boolean(),
  // Disponible : on peut l'acheter ou le louer. Désactivé, le bien reste visible dans le catalogue
  // (s'il est en ligne) mais ne peut être ni acheté ni loué.
  isAvailable: z.boolean(),
}

type PropertyFields = {
  [K in keyof typeof propertyFields]: z.output<(typeof propertyFields)[K]>
}

// Les règles qui lient plusieurs champs. Le champ qui manque porte l'erreur, pour qu'elle
// s'affiche sous lui.
function checkConsistency(value: PropertyFields, ctx: z.RefinementCtx) {
  const missing = (path: keyof PropertyFields, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message })

  if (value.chestType === "chest") {
    if (value.chestCapacity === null) {
      missing("chestCapacity", "Indiquez la capacité du coffre.")
    } else if (value.chestCapacity === 0) {
      missing("chestCapacity", CAPACITY_POSITIVE)
    }
  }
  // Un prix que le mode demande : saisi, et supérieur à 0 (un négatif est déjà refusé par le champ).
  const requirePrice = (
    path: "rentalPrice" | "salePrice",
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
  if (hasSalePrice(value.commercialMode)) {
    requirePrice("salePrice", value.salePrice, "Saisissez le prix de vente.")
  }
}

// Le bien validé : les deux prix et la capacité du coffre sont des nombres (0 = non concerné).
type Normalized<T extends PropertyFields> = Omit<
  T,
  "rentalPrice" | "salePrice" | "chestCapacity"
> & {
  rentalPrice: number
  salePrice: number
  chestCapacity: number
}

// Ce que la validation garde : une capacité sans coffre, ou un prix hors du mode choisi, n'a pas de
// sens (le formulaire peut les garder en mémoire quand on change de choix) : ils sont remis à 0, comme
// la base les enregistre.
function normalize<T extends PropertyFields>(value: T): Normalized<T> {
  return {
    ...value,
    chestCapacity: value.chestType === "chest" ? (value.chestCapacity ?? 0) : 0,
    rentalPrice: hasRentalPrice(value.commercialMode)
      ? (value.rentalPrice ?? 0)
      : 0,
    salePrice: hasSalePrice(value.commercialMode) ? (value.salePrice ?? 0) : 0,
  }
}

// Les photos du bien : au moins une, dans l'ordre voulu (la première est la couverture). Les médias existent
// déjà : l'envoi les a créés.
const photosField = z
  .array(PropertyPhotoInputSchema)
  .min(1, "Ajoutez au moins une photo.")

// Les champs facultatifs reçoivent leur défaut : `CreatePropertyDto` est ce que l'appelant fournit,
// la valeur validée les a tous.
const propertyObject = z.object({
  ...propertyFields,
  description: propertyFields.description.default(""),
  typeId: propertyFields.typeId.default(null),
  address: propertyFields.address.default(null),
  isFurnished: propertyFields.isFurnished.default(false),
  chestType: propertyFields.chestType.default("none"),
  chestCapacity: propertyFields.chestCapacity.default(null),
  mapView: propertyFields.mapView.default(null),
  rentalPrice: propertyFields.rentalPrice.default(null),
  salePrice: propertyFields.salePrice.default(null),
  isOnline: propertyFields.isOnline.default(true),
  isAvailable: propertyFields.isAvailable.default(true),
})

// Les données d'un bien, hors photos, règles inter-champs comprises : ce que le service revalide sur le
// bien entier quand une modification partielle est appliquée.
export const propertyDataSchema = propertyObject
  .superRefine(checkConsistency)
  .transform(normalize)

export type PropertyDataDto = z.input<typeof propertyDataSchema>
export type PropertyData = z.output<typeof propertyDataSchema>

// La création : les données du bien, plus ses photos (au moins une). Le formulaire de l'éditeur
// (quatre étapes) reprend ce schéma. `photos` : les médias que l'envoi a créés (leur id), dans l'ordre
// voulu : la première est la couverture. La modification, elle, ne touche pas aux photos : elles se
// gèrent par la feature `property-photos`.
export const createPropertySchema = propertyObject
  .extend({ photos: photosField })
  .superRefine(checkConsistency)
  .transform(normalize)

export type CreatePropertyDto = z.input<typeof createPropertySchema>
// La valeur validée : tous les champs présents, normalisés.
export type CreateProperty = z.output<typeof createPropertySchema>

// Bien tel qu'il circule dans l'app. Les dates arrivent en texte ISO quand le front lit l'API :
// `coerce` les relit en `Date`. `photos` vient de la feature `property-photos`, dans l'ordre : la première
// est la couverture.
export const PropertySchema = z.object({
  id: z.string(),
  ...propertyFields,
  chestCapacity: storedChestCapacityField,
  rentalPrice: storedPriceField,
  salePrice: storedPriceField,
  photos: z.array(PropertyPhotoSchema),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Property = z.infer<typeof PropertySchema>

// Réponses de l'API que le front valide : la page de biens de `GET /properties` et le résultat
// de la suppression multiple.
export const PropertyCollectionSchema = paginatedSchema(PropertySchema)

// Un bien de la liste de choix du formulaire d'une location / vente (`GET /property-options`) : juste de quoi le
// choisir et calculer le prix de départ. `coverUrl` : l'adresse (`/api/v1/media?key=`) de la couverture, `null` sans photo.
// `isAvailable` : un bien indisponible est listé (il est en ligne) mais ne peut pas être loué ni vendu.
export const PropertyOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  commercialMode: z.enum(PROPERTY_COMMERCIAL_MODES),
  rentalPrice: storedPriceField,
  salePrice: storedPriceField,
  isAvailable: z.boolean(),
  coverUrl: z.string().nullable(),
})

export type PropertyOption = z.infer<typeof PropertyOptionSchema>

// Les biens d'un type de propriété (« Appartement », « Garage »…). Un bien peut n'avoir aucun type : ceux-là forment
// un dernier groupe, `type: null`.
export const PropertyOptionGroupSchema = z.object({
  type: z.object({ id: z.string(), name: z.string() }).nullable(),
  properties: z.array(PropertyOptionSchema),
})

export type PropertyOptionGroup = z.infer<typeof PropertyOptionGroupSchema>

// Réponse de `GET /property-options` que le front valide : une liste de groupes, pas une page.
export const PropertyOptionGroupsSchema = z.array(PropertyOptionGroupSchema)

// Action sur plusieurs biens (suppression), bien par bien : les ids traités, et pour chaque échec son
// id et sa raison (un message écrit pour l'utilisateur).
export const ManyPropertiesResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type ManyPropertiesResult = z.infer<typeof ManyPropertiesResultSchema>

export const DeleteManyPropertiesResultSchema = ManyPropertiesResultSchema
export type DeleteManyPropertiesResult = ManyPropertiesResult

export const propertyIdSchema = z.string().trim().min(1, "Bien introuvable.")

// Modification partielle : seuls les champs envoyés changent. Au moins un est exigé. Les règles
// qui lient plusieurs champs se revérifient sur le bien entier, une fois la modification
// appliquée (le service, ou le mock, repasse par `propertyDataSchema`). `photos`, quand il est envoyé,
// est la liste **entière** des photos voulues, dans l'ordre : ce qui n'y figure plus est retiré, les
// nouveaux médias sont ajoutés (feature `property-photos`). Absent, les photos ne bougent pas.
export const updatePropertySchema = z
  .object({ ...propertyFields, photos: photosField })
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdatePropertyDto = z.input<typeof updatePropertySchema>
export type UpdateProperty = z.output<typeof updatePropertySchema>

// Recherche : chaque mot doit se retrouver dans le nom, l'accroche ou l'adresse.
export const listPropertiesSchema = paginationSchema.extend({
  search: z.string().trim().max(PROPERTY_SEARCH_MAX_LENGTH).default(""),
  typeId: z.string().trim().min(1, "Type de propriété invalide.").optional(),
  categoryId: z.string().trim().min(1, "Catégorie invalide.").optional(),
  commercialMode: z
    .enum(PROPERTY_COMMERCIAL_MODES, "Mode de commercialisation invalide.")
    .optional(),
  isOnline: booleanParam("Filtre « en ligne » invalide.").optional(),
  isAvailable: booleanParam("Filtre « disponible » invalide.").optional(),
  orderBy: z.enum(PROPERTY_SORT_FIELDS).default(DEFAULT_ORDER_BY),
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListPropertiesQuery` est la valeur validée,
// défauts appliqués, que les repositories reçoivent.
export type ListPropertiesDto = z.input<typeof listPropertiesSchema>
export type ListPropertiesQuery = z.infer<typeof listPropertiesSchema>

// --- Le catalogue public (`/properties`, `GET /api/v1/properties/catalog`) ---

// Les tris que le catalogue public propose : la date de mise au catalogue et le nom. **Jamais un prix** : le catalogue
// n'en montre aucun (décision de la Galerie, reprise pour cette page), un tri par prix les laisserait deviner.
export const CATALOG_PROPERTY_SORT_FIELDS = ["createdAt", "name"] as const

// L'état d'un bien sur sa carte, deux états seulement (même règle que la Galerie, `decisions/galerie.md`) : il se déduit
// de `isAvailable`.
export const CATALOG_PROPERTY_STATUSES = ["available", "unavailable"] as const

// La liste du catalogue public : la pagination commune (`page`, `pageSize`, `orderDirection`), la recherche, et les
// filtres **que la Galerie de l'accueil pose déjà dans l'URL** (`toPropertiesUrl`), sous les mêmes noms que
// `listPropertiesSchema`. Ni `isOnline` ni `commercialMode` : le catalogue ne montre que des biens en ligne, et un
// paramètre inconnu est retiré par le schéma (un visiteur ne peut pas demander les biens hors ligne).
export const listCatalogPropertiesSchema = paginationSchema.extend({
  search: z.string().trim().max(PROPERTY_SEARCH_MAX_LENGTH).default(""),
  typeId: z.string().trim().min(1, "Type de propriété invalide.").optional(),
  categoryId: z.string().trim().min(1, "Catégorie invalide.").optional(),
  isAvailable: booleanParam("Filtre « disponible » invalide.").optional(),
  orderBy: z
    .enum(CATALOG_PROPERTY_SORT_FIELDS, "Tri invalide.")
    .default(DEFAULT_ORDER_BY),
})

export type ListCatalogPropertiesDto = z.input<
  typeof listCatalogPropertiesSchema
>
export type ListCatalogPropertiesQuery = z.infer<
  typeof listCatalogPropertiesSchema
>

// Un bien **tel que le catalogue public le lit** : la même projection que la carte de la Galerie (`GalleryProperty`),
// pour que `PropertyGalleryCard` la reçoive telle quelle. Ni prix, ni adresse, ni coordonnées, ni état interne : la
// route est ouverte à tout visiteur.
//
// - `coverUrl` : l'adresse de la couverture (`/api/v1/media?key=`). Un bien catalogué en a toujours une ; `null` ne
//   couvre que la photo retirée entre la lecture de la page et celle des couvertures.
export const CatalogPropertySchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.enum(CATALOG_PROPERTY_STATUSES),
  coverUrl: z.string().nullable(),
})

export type CatalogProperty = z.infer<typeof CatalogPropertySchema>

// Une page du catalogue : `Paginated<CatalogProperty>`, plus `availableTotal`, le nombre de biens **disponibles** parmi
// les `total` qui correspondent aux filtres (« 41 biens, dont 28 disponibles » de l'en-tête).
export const CatalogPropertyCollectionSchema = paginatedSchema(
  CatalogPropertySchema
).extend({ availableTotal: z.number().int().nonnegative() })

export type CatalogPropertyCollection = z.infer<
  typeof CatalogPropertyCollectionSchema
>

// --- La fiche publique d'un bien (`/properties/[id]`, `GET /api/v1/property/[id]/catalog`) ---

// L'identifiant d'un bien dans l'URL de sa fiche : un UUID (`properties.id`, `crypto.randomUUID()`). Tout autre texte ne
// désigne aucun bien : le service répond « introuvable » (404) **sans lire la base**, comme pour un id inconnu, et non
// « requête invalide » (400) — l'adresse d'une fiche qui n'existe pas est une page introuvable.
export const catalogPropertyIdSchema = z.guid("Bien introuvable.")

// Une photo de la fiche publique : l'id de son média (clé stable des vignettes) et son adresse (`/api/v1/media?key=`,
// servie sans compte pour un bien en ligne). Ni le nom du fichier d'origine, ni sa clé de stockage.
export const CatalogPropertyPhotoSchema = z.object({
  id: z.string(),
  url: z.string(),
})

export type CatalogPropertyPhoto = z.infer<typeof CatalogPropertyPhotoSchema>

// Les prix publics d'un bien, selon son mode de commercialisation : `rental` (le loyer) pour la location, `sale` pour la
// vente, les deux pour « les deux ». **Un prix que le mode ne comprend pas n'est pas exposé** (`null`), jamais le 0 que
// la base enregistre. À confirmer sur la maquette `HJoQI` (cf. maquette/decisions/fiche-bien-catalogue.md) : s'ils
// doivent disparaître, retirer ce champ et son composant (`PropertyPrices`) suffit.
export const CatalogPropertyPricesSchema = z.object({
  rental: z.number().int().positive().nullable(),
  sale: z.number().int().positive().nullable(),
})

export type CatalogPropertyPrices = z.infer<typeof CatalogPropertyPricesSchema>

// Le stockage d'un bien, pour le « Résumé du bien » de sa fiche : le type de coffre, et sa capacité en kg quand il en a un
// (`null` sinon, jamais le 0 que la base enregistre).
export const CatalogPropertyStorageSchema = z.object({
  type: z.enum(PROPERTY_CHEST_TYPES),
  capacity: z.number().int().positive().nullable(),
})

export type CatalogPropertyStorage = z.infer<
  typeof CatalogPropertyStorageSchema
>

// Un bien **tel que sa fiche publique le lit** : une projection à part de `Property` (celle du back-office), ouverte à
// tout visiteur. Rien d'autre ne sort de la route :
//
// - `address` : l'adresse saisie par l'agent, sous le nom du bien, `null` quand il n'en a pas ;
// - `status` : `available` / `unavailable` (de `isAvailable`), comme sur les cartes ;
// - `typeName`, `categoryName` : le **nom** du type et de la catégorie, `null` quand ils sont masqués (`isVisible`) ou
//   supprimés — les listes publiques ne les montrent pas non plus ;
// - `description` : `null` quand le bien n'en a pas (la section n'existe pas) ;
// - `photos` : les photos actives, dans l'ordre, la première est la couverture ;
// - `mapView` : le repère et la vue de la carte, `null` sans repère — **c'est lui qui décide si la section Localisation
//   existe**. La légende sous la carte est tirée du repère (`findGtaAddress`) ;
// - `prices` : voir `CatalogPropertyPricesSchema` ;
// - `storage` : voir `CatalogPropertyStorageSchema` ;
// - `isFurnished` : la pastille « Meublé » sous les prix.
//
// Jamais : les autres caractéristiques, le mode de commercialisation, `isOnline`, les dates, quoi que ce soit du
// back-office.
export const CatalogPropertyDetailSchema = z.object({
  id: z.string(),
  name: z.string(),
  tagline: z.string(),
  address: z.string().nullable(),
  description: z.string().nullable(),
  status: z.enum(CATALOG_PROPERTY_STATUSES),
  typeName: z.string().nullable(),
  categoryName: z.string().nullable(),
  photos: z.array(CatalogPropertyPhotoSchema),
  mapView: PropertyMapViewSchema.nullable(),
  prices: CatalogPropertyPricesSchema,
  storage: CatalogPropertyStorageSchema,
  isFurnished: z.boolean(),
})

export type CatalogPropertyDetail = z.infer<typeof CatalogPropertyDetailSchema>

// --- Les biens similaires d'une fiche (`GET /api/v1/property/[id]/catalog/similar`) ---

// Le nombre de biens que la route rend : **5**, alors que la fiche n'en montre que 4 (une rangée de la grille). Le
// cinquième est une réserve : si le bien courant ou un doublon se glissait dans la liste, le front l'écarte (cf.
// `similar-properties.utils.ts`) et la rangée reste pleine.
export const CATALOG_SIMILAR_LIMIT = 5

// La liste des biens similaires : des cartes du catalogue (`CatalogProperty`, celle de `PropertyGalleryCard`), sans prix ni
// adresse. Une liste, pas une page : pas de pagination, au plus `CATALOG_SIMILAR_LIMIT` biens.
export const CatalogSimilarPropertiesSchema = z.array(CatalogPropertySchema)

export type CatalogSimilarProperties = z.infer<
  typeof CatalogSimilarPropertiesSchema
>

// La sélection d'une action multiple : 1 à `DELETE_MANY_PROPERTIES_MAX` identifiants.
const manyIdsSchema = z
  .array(propertyIdSchema)
  .min(1, "Sélectionnez au moins un bien.")
  .max(
    DELETE_MANY_PROPERTIES_MAX,
    `Pas plus de ${DELETE_MANY_PROPERTIES_MAX} biens à la fois.`
  )
  // Un identifiant coché deux fois ne compte qu'une fois.
  .transform((ids) => [...new Set(ids)])

export const deleteManyPropertiesSchema = z.object({ ids: manyIdsSchema })

export type DeleteManyPropertiesDto = z.input<typeof deleteManyPropertiesSchema>

// Rendre plusieurs biens disponibles (`isAvailable: true`) ou indisponibles (`false`).
export const setAvailableManyPropertiesSchema = z.object({
  ids: manyIdsSchema,
  isAvailable: z.boolean("Indiquez si les biens sont disponibles."),
})

export type SetAvailableManyPropertiesDto = z.input<
  typeof setAvailableManyPropertiesSchema
>

// Mettre plusieurs biens en ligne, visibles dans le catalogue (`isOnline: true`), ou les retirer (`false`).
export const setOnlineManyPropertiesSchema = z.object({
  ids: manyIdsSchema,
  isOnline: z.boolean("Indiquez si les biens sont en ligne."),
})

export type SetOnlineManyPropertiesDto = z.input<
  typeof setOnlineManyPropertiesSchema
>
