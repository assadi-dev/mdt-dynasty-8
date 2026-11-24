import { z } from "zod"

import {
  booleanParam,
  dayParam,
  listParam,
  paginatedSchema,
} from "@/core/params"
import { createCollectionQuerySchema } from "@/features/paginations/dto/schema"

import {
  AUDIT_ACTION_CATALOG,
  AUDIT_ACTIONS,
  AUDIT_CATEGORIES,
  AUDIT_CATEGORY_BY_COMMERCIAL_MODE,
  AUDIT_CATEGORY_BY_LINK_SCOPE,
  AUDIT_FIELD_NATURES,
  AUDIT_KINDS,
  AUDIT_RESOURCES,
  categoryOf,
} from "../entities/audit-catalog"

// Catégories d'activité, dans l'ordre des filtres de « Mon profil ».
export const ACTIVITY_TYPES = [
  "sale",
  "rental",
  "property",
  "client",
  "account",
] as const

export const ACTIVITIES_PAGE_SIZE = 8
const SEARCH_MAX_LENGTH = 100

export const ActivityTypeSchema = z.enum(ACTIVITY_TYPES)

export type ActivityType = z.infer<typeof ActivityTypeSchema>

export const ACTIVITY_KPI_KEYS = [
  "sales",
  "rentals",
  "properties",
  "clients",
] as const

// La période des indicateurs : la plage de jours demandée (`null` : sans borne) ; chaque indicateur est ce que la fiche a créé dedans,
// et son écart avec la période précédente de même durée qui la touche (`null` quand il n'y en a pas : sans début, il n'y a pas de
// « période précédente »).
export const ActivitySummarySchema = z.object({
  from: z.string().nullable(),
  to: z.string().nullable(),
  kpis: z.array(
    z.object({
      key: z.enum(ACTIVITY_KPI_KEYS),
      value: z.number().int(),
      delta: z.number().int().nullable(),
    })
  ),
})

export type ActivitySummary = z.infer<typeof ActivitySummarySchema>

// La plage de jours d'une période : des jours `AAAA-MM-JJ`, bornes comprises, lus à l'heure du serveur ; une borne absente n'en pose pas.
const activityDayRange = {
  from: dayParam("La date de début doit être un jour au format AAAA-MM-JJ."),
  to: dayParam("La date de fin doit être un jour au format AAAA-MM-JJ."),
}

const dayRangeIsOrdered = {
  check: ({ from, to }: { from?: string; to?: string }) =>
    !from || !to || from <= to,
  options: {
    message: "La date de début ne peut pas suivre la date de fin.",
    path: ["from"],
  },
}

// Filtres de la liste. Les valeurs absentes prennent leur défaut ; sans période, toutes les actions.
export const listMyActivitiesSchema = z
  .object({
    // Les catégories choisies (choix multiple) ; aucune = toutes celles du profil.
    types: z.array(ActivityTypeSchema).default([]),
    search: z.string().trim().max(SEARCH_MAX_LENGTH).default(""),
    ...activityDayRange,
    offset: z.number().int().min(0).default(0),
  })
  .refine(dayRangeIsOrdered.check, dayRangeIsOrdered.options)

export type ListMyActivitiesDto = z.input<typeof listMyActivitiesSchema>

export const activitySummaryPeriodSchema = z
  .object(activityDayRange)
  .refine(dayRangeIsOrdered.check, dayRangeIsOrdered.options)

export type ActivitySummaryDto = z.input<typeof activitySummaryPeriodSchema>

// ─── Le journal : écriture et lecture (cf. `decisions/historique-des-actions.md`) ───

export const AuditCategorySchema = z.enum(AUDIT_CATEGORIES)
export const AuditResourceSchema = z.enum(AUDIT_RESOURCES)
export const AuditActionSchema = z.enum(AUDIT_ACTIONS)

// La version du contrat de `data`. Elle monte quand sa forme change ; une version inconnue s'affiche à la lecture avec ses
// clés brutes, sans faire échouer la page.
export const AUDIT_DATA_VERSION = 1

// Une valeur du journal : n'importe quel JSON. **Aucune limite de longueur** (décidé le 21/11/2026), ni ici ni dans `data`.
const AuditValueSchema = z.json()
const AuditValuesSchema = z.record(z.string(), AuditValueSchema)
const AuditItemSchema = z.object({ id: z.string(), name: z.string() })

// Une propriété modifiée, sous l'une de ses trois formes : ancien / nouveau, texte riche (blocs de Markdown retirés et ajoutés),
// liste (éléments ajoutés et retirés).
export const AuditChangeSchema = z.union([
  z.object({ field: z.string(), from: AuditValueSchema, to: AuditValueSchema }),
  z.object({
    field: z.string(),
    chars: z.object({
      from: z.number().int().nonnegative(),
      to: z.number().int().nonnegative(),
    }),
    removed: z.array(z.string()),
    added: z.array(z.string()),
  }),
  z.object({
    field: z.string(),
    added: z.array(AuditItemSchema),
    removed: z.array(AuditItemSchema),
  }),
])

export type AuditChange = z.infer<typeof AuditChangeSchema>

// Le détail d'une ligne : sa forme dépend de l'action (`AUDIT_KINDS`).
export const AuditDataSchema = z.object({
  v: z.number().int().min(1).default(AUDIT_DATA_VERSION),
  input: AuditValuesSchema.optional(),
  changes: z.array(AuditChangeSchema).optional(),
  snapshot: AuditValuesSchema.optional(),
  context: AuditValuesSchema.optional(),
})

export type AuditData = z.infer<typeof AuditDataSchema>

// Une action à journaliser, telle que les autres features la décrivent. `authorId` est la fiche de l'employé qui agit (null : une
// action sans employé, comme le seed). `searchTerms` s'ajoutent au nom de la cible pour la recherche (noms des références, appareil
// d'une connexion). Une ligne qui ne respecte pas la forme de son action est refusée : mieux vaut le voir que l'écrire de travers.
export const recordAuditSchema = z
  .object({
    authorId: z.string().nullable(),
    action: AuditActionSchema,
    targetId: z.string().nullable().default(null),
    targetLabel: z
      .string()
      .nullable()
      .default(null)
      .transform((label) => label?.trim() || null),
    batchId: z.string().nullable().default(null),
    searchTerms: z.array(z.string()).default([]),
    data: AuditDataSchema.default({ v: AUDIT_DATA_VERSION }),
    // La date de l'action quand ce n'est pas maintenant : la reprise des données de la V1 date ses lignes de la création de la fiche.
    // Absente, la base date la ligne à l'écriture (toute action ordinaire). Jamais lue d'une requête : seuls les services la posent.
    createdAt: z.date().optional(),
  })
  .superRefine((event, ctx) => {
    const { kind, category } = AUDIT_ACTION_CATALOG[event.action]
    const missing = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: ["data", path], message })

    if (kind === "created" && !event.data.input) {
      missing("input", "Une création porte la saisie (`input`).")
    }
    if (kind === "updated" && !event.data.changes?.length) {
      missing(
        "changes",
        "Une modification porte au moins un changement (`changes`)."
      )
    }
    if (kind === "deleted" && !event.data.snapshot) {
      missing("snapshot", "Une suppression porte l'instantané (`snapshot`).")
    }
    if (
      category === AUDIT_CATEGORY_BY_COMMERCIAL_MODE &&
      categoryOf(event.action, event.data.context) === null
    ) {
      missing(
        "context",
        "Une transaction porte son mode (`context.commercialMode` : sale ou rental)."
      )
    }
    if (
      category === AUDIT_CATEGORY_BY_LINK_SCOPE &&
      categoryOf(event.action, event.data.context) === null
    ) {
      missing(
        "context",
        "Un lien porte sa portée (`context.linkScope` : agency ou personal)."
      )
    }
  })

export type RecordAuditDto = z.input<typeof recordAuditSchema>
export type RecordAudit = z.output<typeof recordAuditSchema>

// Les colonnes de la page admin sur lesquelles le journal se trie. `author` trie par le nom de l'auteur (nom, puis prénom). Par défaut :
// la date, la plus récente d'abord (`createdAt` décroissant), quand rien n'est demandé.
export const AUDIT_LOG_SORT_FIELDS = [
  "createdAt",
  "author",
  "action",
  "category",
  "targetLabel",
] as const

// La liste du journal d'agence (`audit-log:read-all`). Recherche : chaque mot dans le nom de la cible, les noms des références ou
// l'appareil (`searchText`), ou dans le nom de l'auteur. Filtres : un par champ, absent = tous.
const listAuditLogsBase = createCollectionQuerySchema({
  sortFields: AUDIT_LOG_SORT_FIELDS,
  defaultOrderBy: "createdAt",
  filters: {
    // La période : la date de l'action, jours compris (`2026-11-16` à `2026-11-20` couvrent la semaine entière). Des jours
    // `AAAA-MM-JJ`, lus à l'heure du serveur, comme celle du tableau de bord ; une borne absente n'en pose pas.
    from: dayParam("La date de début doit être un jour au format AAAA-MM-JJ."),
    to: dayParam("La date de fin doit être un jour au format AAAA-MM-JJ."),
    // Les auteurs (des fiches d'employés ; `authorIds=a,b` : l'un ou l'autre).
    authorIds: listParam("Auteur invalide.").optional(),
    // Les familles (`categories=sale,rental` : l'une ou l'autre), les ressources et les actions (le filtre fin).
    categories: listParam("Catégorie invalide.")
      .pipe(z.array(AuditCategorySchema, "Catégorie invalide."))
      .optional(),
    resources: listParam("Ressource invalide.")
      .pipe(z.array(AuditResourceSchema, "Ressource invalide."))
      .optional(),
    actions: listParam("Action invalide.")
      .pipe(z.array(AuditActionSchema, "Action invalide."))
      .optional(),
    // L'historique d'une fiche (un client, un bien) : sa cible, avec la ressource.
    targetId: z.string().trim().min(1, "Cible invalide.").optional(),
    // Les lignes d'une même action groupée.
    batchId: z.string().trim().min(1, "Lot invalide.").optional(),
    // « À restaurer » : les suppressions que rien n'a restaurées depuis. Réservé au rôle système (`audit-log:restore`).
    restorable: booleanParam("Filtre « à restaurer » invalide.").optional(),
  },
})

export const listAuditLogsSchema = listAuditLogsBase.refine(
  ({ from, to }) => !from || !to || from <= to,
  {
    message: "La date de début ne peut pas suivre la date de fin.",
    path: ["from"],
  }
)

// Ce que l'appelant fournit (tout est facultatif) ; `ListAuditLogsQuery` est la valeur validée, défauts appliqués, que les
// repositories reçoivent.
export type ListAuditLogsDto = z.input<typeof listAuditLogsSchema>
export type ListAuditLogsQuery = z.infer<typeof listAuditLogsSchema>

// ─── Le journal : la lecture, les vues que l'API rend (cf. `entities/audit-view.ts`) ───
// Les valeurs de la réponse sont des `string` (pas les enums du catalogue) : une action ou une catégorie retirée du catalogue reste
// lisible dans une ligne ancienne, sans faire échouer la page.

// L'auteur d'une ligne : la fiche de l'employé (nom, photo, grade), `null` pour une action sans employé (seed, reprise de la V1).
export const AuditAuthorSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  photoUrl: z.string().nullable(),
  // Le grade (le nom du rôle du compte), `null` sans compte (compte supprimé).
  role: z.string().nullable(),
})

export type AuditAuthor = z.infer<typeof AuditAuthorSchema>

// Une ligne de la liste : de quoi dessiner la ligne, jamais `data` en entier (il peut être volumineux).
export const AuditLogSchema = z.object({
  id: z.string(),
  createdAt: z.coerce.date(),
  action: z.string(),
  resource: z.string(),
  category: z.string(),
  // « Client modifié », « Vente ajoutée » : calculé à la lecture.
  title: z.string(),
  // Une modification : les libellés des champs modifiés (« Nom, Prix de vente ») ; sinon `null`.
  summary: z.string().nullable(),
  // La cible **à l'instant de l'action** (jamais relue) ; l'identifiant n'a pas de clé étrangère : la cible peut avoir disparu.
  target: z.object({ id: z.string().nullable(), label: z.string().nullable() }),
  author: AuditAuthorSchema.nullable(),
  // Les lignes d'une même action groupée partagent ce lot.
  batchId: z.string().nullable(),
  // Une transaction : son mode et son total (de la saisie ou de l'instantané), pour la pastille de la ligne.
  commercialMode: z.enum(["rental", "sale"]).nullable(),
  amount: z.number().nullable(),
  // Une suppression qu'aucune ligne n'a suivie, d'une ressource restaurable : « Restaurer » (rôle système) n'est proposé que pour elle.
  restorable: z.boolean(),
})

export type AuditLog = z.infer<typeof AuditLogSchema>

export const AuditLogCollectionSchema = paginatedSchema(AuditLogSchema)

const AuditItemViewSchema = z.object({ id: z.string(), name: z.string() })
const AuditNatureSchema = z.enum([...AUDIT_FIELD_NATURES, "unknown"])

export const AuditChangeViewSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("value"),
    field: z.string(),
    label: z.string(),
    nature: AuditNatureSchema,
    from: AuditValueSchema,
    to: AuditValueSchema,
  }),
  z.object({
    type: z.literal("rich"),
    field: z.string(),
    label: z.string(),
    chars: z.object({ from: z.number(), to: z.number() }),
    removed: z.array(z.string()),
    added: z.array(z.string()),
  }),
  z.object({
    type: z.literal("list"),
    field: z.string(),
    label: z.string(),
    added: z.array(AuditItemViewSchema),
    removed: z.array(AuditItemViewSchema),
  }),
])

export const AuditEntryViewSchema = z.object({
  field: z.string(),
  label: z.string(),
  nature: AuditNatureSchema,
  value: AuditValueSchema,
})

// Le détail d'une ligne, chargé à la demande par son identifiant : selon la forme de l'action, ce qui a changé (`changes`), ce qui a été
// saisi (`input`) ou l'instantané de ce qui a été supprimé (`snapshot`), avec le contexte.
export const AuditLogDetailSchema = AuditLogSchema.extend({
  kind: z.enum(AUDIT_KINDS),
  // La version de `data` lue ; une version inconnue s'affiche avec ses clés brutes.
  version: z.number().int(),
  changes: z.array(AuditChangeViewSchema),
  input: z.array(AuditEntryViewSchema),
  snapshot: z.array(AuditEntryViewSchema),
  context: z.record(z.string(), AuditValueSchema),
})

export type AuditLogDetail = z.infer<typeof AuditLogDetailSchema>

export const auditLogIdSchema = z
  .string()
  .trim()
  .min(1, "Ligne du journal introuvable.")

// « Mes activités » : la même vue (`AuditLog`) que la page admin, bornée aux actions de la fiche de la session. Chargée par pages de
// `ACTIVITIES_PAGE_SIZE` lignes (« Charger plus ») : `nextOffset` est le décalage de la page suivante, `null` à la dernière.
export const ActivityPageSchema = z.object({
  items: z.array(AuditLogSchema),
  // Nombre d'actions qui correspondent aux filtres, toutes pages confondues.
  total: z.number().int(),
  nextOffset: z.number().int().nullable(),
})

export type ActivityPage = z.infer<typeof ActivityPageSchema>
