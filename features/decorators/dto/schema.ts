import { z } from "zod"

import { createdAtSchema } from "@/core/dates"
import { ORDER_DIRECTIONS, paginatedSchema } from "@/core/params"
import {
  createCollectionQuerySchema,
  SEARCH_MAX_LENGTH,
} from "@/features/paginations/dto/schema"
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

// Les réalisations d'un décorateur : au plus `DECORATOR_WORKS_MAX` images, de `DECORATOR_WORK_MAX_SIZE` au plus
// chacune (les photos de biens restent à 800 Ko), vérifié par le service sur le média envoyé.
export const DECORATOR_WORKS_MAX = 30
export const DECORATOR_WORK_MAX_SIZE = 2 * 1024 * 1024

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
  // Le nombre de réalisations (la liste elle-même se lit par `listWorks`).
  worksCount: z.number().int().min(0),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Decorator = z.infer<typeof DecoratorSchema>

// Une réalisation, telle qu'elle circule dans l'app. Son `id` est celui du **média** (table `medias`).
// `position` : le rang d'affichage, 1 = en premier. `url` : `/api/v1/media?key=…`, lisible sans compte (la page
// publique `/decorators` les montre, cf. `isPublicWork`).
export const DecoratorWorkSchema = z.object({
  id: z.string(),
  name: z.string(),
  position: z.number().int().min(1),
  url: z.string(),
})

export type DecoratorWork = z.infer<typeof DecoratorWorkSchema>

export const DecoratorWorkListSchema = z.array(DecoratorWorkSchema)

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

// La fiche d'un décorateur **telle que la fenêtre de la page publique `/decorators` la lit**, au clic sur sa carte : la
// projection publique plus ce qui permet de le joindre et de le choisir — téléphone, email, expérience, temps de création
// moyen (11/11/2026, demandé par l'utilisateur : ses coordonnées sont publiques, à l'inverse de la décision du 06/11 qui
// les gardait hors du catalogue). Les textes absents reviennent vides (`""`). **Lue à la demande, un décorateur à la fois**
// (`GET /api/v1/decorator/[id]/catalog`) : les listes (accueil, grille, HTML préchargé) restent en `PublicDecorator`, sans
// coordonnées, et la recherche publique ne les cherche toujours pas.
//
// `works` : ses réalisations, dans l'ordre, pour la fenêtre « Voir les réalisations » (demandé le 20/12/2026) : un id et
// une adresse, jamais le nom d'origine du fichier.
export const PublicDecoratorDetailSchema = PublicDecoratorSchema.extend({
  works: z.array(DecoratorWorkSchema.pick({ id: true, url: true })),
  phone: z.string(),
  email: z.string(),
  experience: z.string(),
  averageCreationTime: z.string(),
})

export type PublicDecoratorDetail = z.infer<typeof PublicDecoratorDetailSchema>

// L'identifiant lu par la fiche publique : un UUID (`guid` : la forme seule, comme la fiche d'un bien). Un autre texte ne
// désigne aucun décorateur : le service répond « introuvable » (404) **sans lire la base**, comme pour un id inconnu, et
// non « requête invalide » (400).
export const catalogDecoratorIdSchema = z.guid("Décorateur introuvable.")

// La longueur maximale d'une recherche de la page publique : celle de toutes les listes (`SEARCH_MAX_LENGTH`). Le
// navigateur coupe la recherche de l'URL à cette longueur plutôt que de la faire refuser.
export const DECORATOR_SEARCH_MAX_LENGTH = SEARCH_MAX_LENGTH

// Les tris que la page publique propose : le nom de famille (départagé par le prénom, puis l'id) et la date d'inscription.
export const CATALOG_DECORATOR_SORT_FIELDS = ["lastName", "createdAt"] as const

// Le tri par défaut de la page publique : les derniers inscrits d'abord (« Plus récents », demandé le 20/12/2026).
export const DEFAULT_CATALOG_DECORATOR_ORDER_BY = "createdAt"
export const DEFAULT_CATALOG_DECORATOR_ORDER_DIRECTION = "desc"

// La liste du catalogue public : la pagination commune, la recherche et le tri sur une liste fermée de colonnes
// (`CATALOG_DECORATOR_SORT_FIELDS`), par défaut les plus récents. **La recherche ne porte que sur le prénom, le nom et le type
// de décoration** (le repository, `findCatalogPage`) : ni le téléphone, ni l'email, ni l'expérience, qu'un visiteur ne doit
// pas pouvoir deviner à force d'essais. Aucun filtre ; un paramètre inconnu est retiré par le schéma.
export const listCatalogDecoratorsSchema = createCollectionQuerySchema({
  sortFields: CATALOG_DECORATOR_SORT_FIELDS,
  defaultOrderBy: DEFAULT_CATALOG_DECORATOR_ORDER_BY,
}).extend({
  orderDirection: z
    .enum(ORDER_DIRECTIONS, "Sens de tri invalide.")
    .default(DEFAULT_CATALOG_DECORATOR_ORDER_DIRECTION),
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListCatalogDecoratorsQuery` est la valeur validée, défauts appliqués,
// que le repository reçoit.
export type ListCatalogDecoratorsDto = z.input<
  typeof listCatalogDecoratorsSchema
>
export type ListCatalogDecoratorsQuery = z.infer<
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
  // La date de création d'un décorateur repris d'une autre source (l'outil d'import de la V1) ; absente, c'est maintenant.
  createdAt: createdAtSchema.optional(),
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
  .omit({ photoId: true, createdAt: true })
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

// Les réalisations telles que le décorateur les aura : la liste **entière** des ids de médias, dans l'ordre (la
// première sert de fond à la fiche). Un média absent de la liste est effacé, un nouveau est ajouté, une liste vide
// efface tout. Un id répété ne compte qu'une fois (le premier rang gagne).
export const replaceDecoratorWorksSchema = z.object({
  mediaIds: z
    .array(z.string().trim().min(1, "Fichier introuvable."))
    .transform((ids) => [...new Set(ids)])
    .pipe(
      z
        .array(z.string())
        .max(
          DECORATOR_WORKS_MAX,
          `Pas plus de ${DECORATOR_WORKS_MAX} réalisations par décorateur.`
        )
    ),
})

export type ReplaceDecoratorWorksDto = z.input<
  typeof replaceDecoratorWorksSchema
>
