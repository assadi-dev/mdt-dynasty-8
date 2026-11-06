import { z } from "zod"

import { paginatedSchema, paginationSchema } from "@/core/params"
import { createCollectionQuerySchema } from "@/features/paginations/dto/schema"
import {
  PHONE_MAX_LENGTH,
  PHONE_PATTERN,
  PHONE_SUFFIX_MAX_LENGTH,
} from "@/lib/phone"

export const DECORATOR_NAME_MAX_LENGTH = 60
export const DECORATOR_EMAIL_MAX_LENGTH = 120
export const DECORATOR_EXPERIENCE_MAX_LENGTH = 60
export const DECORATOR_CREATION_TIME_MAX_LENGTH = 100
export const DECORATOR_DECORATION_TYPE_MAX_LENGTH = 500
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_DECORATORS_MAX = 100

// Colonnes sur lesquelles la liste se trie.
export const DECORATOR_SORT_FIELDS = [
  "lastName",
  "firstName",
  "createdAt",
  "updatedAt",
] as const

// Décorateur tel qu'il circule dans l'app (le back-office). Le catalogue public, lui, lit `PublicDecorator`, sans
// coordonnées. Les textes absents en base reviennent vides (`""`) : l'UI n'a pas de `null` à gérer. `photoUrl` : l'adresse de la photo
// (`/api/v1/media?key=`, lisible sans compte, cf. `isPublicPhoto`), null sans photo. Les dates arrivent en
// texte ISO quand le front lit l'API : `coerce` les relit en `Date`.
export const DecoratorSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  phone: z.string(),
  email: z.string(),
  experience: z.string(),
  averageCreationTime: z.string(),
  decorationType: z.string(),
  photoId: z.string().nullable(),
  photoUrl: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Decorator = z.infer<typeof DecoratorSchema>

export const DecoratorCollectionSchema = paginatedSchema(DecoratorSchema)

// La section « Les signatures » de l'accueil du catalogue public (maquette `a6sFds`, bloc `hSAsy`) montre les derniers
// décorateurs inscrits, dans un carrousel : `PUBLIC_DECORATORS_MAX` au plus. C'est aussi le nombre que
// `DecoratorsServicesImpl.latest()` lit en base.
export const PUBLIC_DECORATORS_MAX = 8

// Un décorateur **tel que la vitrine du catalogue le lit** : son nom, ce qu'il décore (« Méditerranéen chaleureux », le
// `decorationType` de la fiche) et sa photo. **Ni téléphone, ni email, ni expérience** : `DecoratorSchema`, que la liste
// `GET /api/v1/decorators` du back-office renvoie en entier, porte les coordonnées du décorateur, qu'une page ouverte à tout
// visiteur (et son HTML préchargé) n'a pas à embarquer. `photoUrl` : l'adresse de la photo (`/api/v1/media?key=`, lisible
// sans compte), `null` sans photo (la photo est facultative).
export const PublicDecoratorSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  decorationType: z.string(),
  photoUrl: z.string().nullable(),
})

export type PublicDecorator = z.infer<typeof PublicDecoratorSchema>

// La réponse de `GET /api/v1/decorators/latest` : **une liste ordonnée, pas une page**, du plus récemment inscrit au plus
// ancien (`createdAt` décroissant).
export const PublicDecoratorsSchema = z
  .array(PublicDecoratorSchema)
  .max(PUBLIC_DECORATORS_MAX)

export type PublicDecorators = z.infer<typeof PublicDecoratorsSchema>

// La réponse de `GET /api/v1/decorators/catalog` : **une page** de la page publique `/decorators`, en projection publique.
export const PublicDecoratorCollectionSchema = paginatedSchema(
  PublicDecoratorSchema
)

export type PublicDecoratorCollection = z.infer<
  typeof PublicDecoratorCollectionSchema
>

// La liste du catalogue public : la seule pagination (`page`, `pageSize`). **Ni recherche, ni tri, ni filtre** : l'ordre est
// fixe (du plus récent au plus ancien, posé par le service), et un paramètre inconnu est retiré par le schéma.
export const listCatalogDecoratorsSchema = paginationSchema.pick({
  page: true,
  pageSize: true,
})

export type ListCatalogDecoratorsDto = z.input<
  typeof listCatalogDecoratorsSchema
>

// Suppression de plusieurs décorateurs, décorateur par décorateur : les ids supprimés, et pour chaque échec
// son id et sa raison (un message écrit pour l'utilisateur).
export const DeleteManyDecoratorsResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type DeleteManyDecoratorsResult = z.infer<
  typeof DeleteManyDecoratorsResultSchema
>

export const decoratorIdSchema = z
  .string()
  .trim()
  .min(1, "Décorateur introuvable.")

function nameField(missing: string) {
  return z
    .string()
    .trim()
    .min(1, missing)
    .max(
      DECORATOR_NAME_MAX_LENGTH,
      `Trop long (${DECORATOR_NAME_MAX_LENGTH} caractères au plus).`
    )
}

// Un texte libre facultatif : vide = pas de valeur.
function optionalText(max: number) {
  return z.string().trim().max(max, `Trop long (${max} caractères au plus).`)
}

// Facultatif : vide = pas de numéro.
const phoneField = z
  .string()
  .trim()
  .max(PHONE_MAX_LENGTH, "Numéro de téléphone trop long.")
  .refine(
    (value) => value === "" || PHONE_PATTERN.test(value),
    "Numéro de téléphone invalide."
  )

// Facultatif : vide = pas d'email (la V1 obligeait à saisir « x »). Enregistré en minuscules.
const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .max(DECORATOR_EMAIL_MAX_LENGTH, "Adresse email trop longue.")
  .refine(
    (value) => value === "" || z.email().safeParse(value).success,
    "Adresse email invalide."
  )

// Un média déjà envoyé (`medias.id`) ; `null` : pas de photo.
const photoIdField = z.string().trim().min(1, "Fichier introuvable.").nullable()

// Sans valeurs par défaut : `updateDecoratorSchema` en dérive, et un défaut y écraserait en base un champ que
// l'appelant n'a pas envoyé. La photo n'en fait pas partie : elle a sa propre action (`updatePhoto`).
const decoratorFields = {
  firstName: nameField("Saisissez le prénom."),
  lastName: nameField("Saisissez le nom."),
  phone: phoneField,
  email: emailField,
  // Texte libre, comme dans la V1 (« Amateur »).
  experience: optionalText(DECORATOR_EXPERIENCE_MAX_LENGTH),
  averageCreationTime: optionalText(DECORATOR_CREATION_TIME_MAX_LENGTH),
  decorationType: optionalText(DECORATOR_DECORATION_TYPE_MAX_LENGTH),
}

// Le formulaire d'ajout reprend ce schéma. Tout sauf le prénom et le nom peut manquer, la photo comprise (la
// dernière étape du formulaire est facultative). `CreateDecoratorDto` est ce que l'appelant fournit, la valeur
// validée a tous les champs.
export const createDecoratorSchema = z.object({
  ...decoratorFields,
  phone: phoneField.default(""),
  email: emailField.default(""),
  experience: decoratorFields.experience.default(""),
  averageCreationTime: decoratorFields.averageCreationTime.default(""),
  decorationType: decoratorFields.decorationType.default(""),
  photoId: photoIdField.default(null),
})

export type CreateDecoratorDto = z.input<typeof createDecoratorSchema>
export type CreateDecorator = z.infer<typeof createDecoratorSchema>

// Le téléphone tel que le **formulaire** le saisit : ce qui suit le préfixe « 555- » (« 1728 »), pas le numéro
// entier ; `toPhone` (`lib/phone.ts`) le complète à l'envoi. Facultatif, comme pour l'API : vide = pas de
// numéro. La seule borne est celle de l'API (le numéro entier tient dans `PHONE_MAX_LENGTH` caractères), dite
// ici pour qu'elle s'affiche sous le champ plutôt qu'en erreur serveur.
export const decoratorPhoneSuffixSchema = z
  .string()
  .trim()
  .max(PHONE_SUFFIX_MAX_LENGTH, "Numéro de téléphone trop long.")
  .refine(
    (value) => value === "" || /^\d+$/.test(value),
    "Le numéro ne contient que des chiffres."
  )

// Le formulaire d'ajout et de modification (fenêtre en trois étapes) : le schéma de la création sans la photo,
// qui a sa propre étape et sa propre route, et le téléphone sans son préfixe.
export const decoratorFormSchema = createDecoratorSchema
  .omit({ photoId: true })
  .extend({ phone: decoratorPhoneSuffixSchema.default("") })

export type DecoratorFormDto = z.input<typeof decoratorFormSchema>
export type DecoratorForm = z.infer<typeof decoratorFormSchema>

// Modification partielle : seuls les champs envoyés changent. Au moins un champ est exigé.
export const updateDecoratorSchema = z
  .object(decoratorFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdateDecoratorDto = z.infer<typeof updateDecoratorSchema>

// Pose une photo (`photoId` : un média déjà envoyé) ou la retire (`null`).
export const updateDecoratorPhotoSchema = z.object({ photoId: photoIdField })

export type UpdateDecoratorPhotoDto = z.input<typeof updateDecoratorPhotoSchema>

// Recherche : chaque mot dans le prénom, le nom, le téléphone, l'email, l'expérience ou le type de décoration.
// Pas de filtre : l'expérience est un texte libre.
export const listDecoratorsSchema = createCollectionQuerySchema({
  sortFields: DECORATOR_SORT_FIELDS,
  defaultOrderBy: "createdAt",
})

export type ListDecoratorsDto = z.input<typeof listDecoratorsSchema>
export type ListDecoratorsQuery = z.infer<typeof listDecoratorsSchema>

// La sélection d'une suppression multiple : 1 à `DELETE_MANY_DECORATORS_MAX` identifiants.
export const deleteManyDecoratorsSchema = z.object({
  ids: z
    .array(decoratorIdSchema)
    .min(1, "Sélectionnez au moins un décorateur.")
    .max(
      DELETE_MANY_DECORATORS_MAX,
      `Pas plus de ${DELETE_MANY_DECORATORS_MAX} décorateurs à la fois.`
    )
    // Un identifiant coché deux fois ne compte qu'une fois.
    .transform((ids) => [...new Set(ids)]),
})

export type DeleteManyDecoratorsDto = z.input<typeof deleteManyDecoratorsSchema>
