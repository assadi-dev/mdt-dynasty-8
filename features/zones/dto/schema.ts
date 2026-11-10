import { z } from "zod"

import {
  DEFAULT_ORDER_BY,
  paginatedSchema,
  paginationSchema,
} from "@/core/params"

export const ZONE_NAME_MAX_LENGTH = 60
export const ZONE_DESCRIPTION_MAX_LENGTH = 255
export const ZONE_SEARCH_MAX_LENGTH = 100
// Plafond d'une suppression multiple : borne la taille de la requête SQL.
export const DELETE_MANY_ZONES_MAX = 100

// Colonnes sur lesquelles la liste se trie.
export const ZONE_SORT_FIELDS = ["name", "createdAt", "updatedAt"] as const

// Zone telle qu'elle circule dans l'app. Les dates arrivent en texte ISO quand le front lit
// l'API : `coerce` les relit en `Date`.
export const ZoneSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Zone = z.infer<typeof ZoneSchema>

// Réponse de `GET /zones` que le front valide. Un lecteur qui n'a pas besoin du nombre de marges (la liste de
// choix de l'affectation d'un employé) valide avec ce schéma : zod ignore le champ en plus.
export const ZoneCollectionSchema = paginatedSchema(ZoneSchema)

// Une zone de la liste et le nombre de marges (types de transaction non supprimés) qui l'ont pour secteur :
// l'onglet « Secteurs » l'affiche, et la suppression est refusée tant qu'il n'est pas à zéro.
export const ZoneWithUsageSchema = ZoneSchema.extend({
  transactionTypeCount: z.number().int().min(0),
})

export type ZoneWithUsage = z.infer<typeof ZoneWithUsageSchema>

export const ZoneWithUsageCollectionSchema =
  paginatedSchema(ZoneWithUsageSchema)

// Résultat de la suppression de plusieurs zones, zone par zone : les ids traités, et pour chaque
// échec son id et sa raison (un message écrit pour l'utilisateur).
export const DeleteManyZonesResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type DeleteManyZonesResult = z.infer<typeof DeleteManyZonesResultSchema>

export const zoneIdSchema = z.string().trim().min(1, "Zone introuvable.")

// Sans valeurs par défaut : `updateZoneSchema` en dérive, et un défaut y écraserait en base un
// champ que l'appelant n'a pas envoyé.
const zoneFields = {
  name: z
    .string()
    .trim()
    .min(1, "Saisissez le nom de la zone.")
    .max(
      ZONE_NAME_MAX_LENGTH,
      `Trop long (${ZONE_NAME_MAX_LENGTH} caractères au plus).`
    ),
  // Facultative. `null` (ou un texte vide, que le service range en `null`) efface la description
  // d'une zone ; l'omettre la laisse telle quelle.
  description: z
    .string()
    .trim()
    .max(
      ZONE_DESCRIPTION_MAX_LENGTH,
      `Trop long (${ZONE_DESCRIPTION_MAX_LENGTH} caractères au plus).`
    )
    .nullable()
    .optional(),
}

// Le formulaire de création reprend ce schéma : seul le nom est obligatoire.
export const createZoneSchema = z.object(zoneFields)

export type CreateZoneDto = z.input<typeof createZoneSchema>

// Le fichier d'amorçage du seed (`features/zones/data/zones.json`) : `[{ "name": "Nord" }]`, une entrée par
// zone à créer, de la même forme que le formulaire de création (`description` facultative). `ZoneSeedFile` est
// ce que le seed lit.
export const zoneSeedFileSchema = z
  .array(createZoneSchema)
  .min(1, "Aucune zone dans le fichier d'amorçage.")

export type ZoneSeedFile = z.input<typeof zoneSeedFileSchema>

// Modification partielle : seuls les champs envoyés changent. Au moins un est exigé.
export const updateZoneSchema = z
  .object(zoneFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdateZoneDto = z.infer<typeof updateZoneSchema>

// Recherche : chaque mot doit se retrouver dans le nom ou dans la description.
export const listZonesSchema = paginationSchema.extend({
  search: z.string().trim().max(ZONE_SEARCH_MAX_LENGTH).default(""),
  orderBy: z.enum(ZONE_SORT_FIELDS).default(DEFAULT_ORDER_BY),
})

// Ce que l'appelant fournit (tout est facultatif) ; `ListZonesQuery` est la valeur validée,
// défauts appliqués, que les repositories reçoivent.
export type ListZonesDto = z.input<typeof listZonesSchema>
export type ListZonesQuery = z.infer<typeof listZonesSchema>

// La sélection d'une action multiple : 1 à `DELETE_MANY_ZONES_MAX` identifiants.
export const deleteManyZonesSchema = z.object({
  ids: z
    .array(zoneIdSchema)
    .min(1, "Sélectionnez au moins une zone.")
    .max(
      DELETE_MANY_ZONES_MAX,
      `Pas plus de ${DELETE_MANY_ZONES_MAX} zones à la fois.`
    )
    // Un identifiant coché deux fois ne compte qu'une fois.
    .transform((ids) => [...new Set(ids)]),
})

export type DeleteManyZonesDto = z.input<typeof deleteManyZonesSchema>
