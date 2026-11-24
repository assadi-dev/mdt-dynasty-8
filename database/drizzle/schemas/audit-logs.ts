import { sql } from "drizzle-orm"
import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core"

import { employees } from "./employees"

// Le détail d'une ligne du journal (`audit_logs.data`), cf. `decisions/historique-des-actions.md`. Défini ici (et non
// importé de `features/`) : le schéma Zod de la feature `audit` le valide et doit rester compatible.
// Une référence (type de bien, client, secteur) est figée avec son nom : le journal reste lisible après un renommage.
export type AuditReferenceJson = { id: string; label: string }
// Un élément d'une liste (une photo) : les données brutes, jamais le contenu du fichier.
export type AuditItemJson = { id: string; name: string }
export type AuditValueJson =
  | string
  | number
  | boolean
  | null
  | AuditReferenceJson
  | AuditValueJson[]
  | { [key: string]: AuditValueJson }
// Une propriété modifiée, sous l'une de ses trois formes : l'ancienne et la nouvelle valeur ; un texte riche (la
// description d'un bien), par ses blocs de Markdown retirés et ajoutés ; une liste, par ses éléments ajoutés et retirés.
export type AuditChangeJson =
  | { field: string; from: AuditValueJson; to: AuditValueJson }
  | {
      field: string
      chars: { from: number; to: number }
      removed: string[]
      added: string[]
    }
  | { field: string; added: AuditItemJson[]; removed: AuditItemJson[] }
// Sa forme dépend de l'action : `input` (création), `changes` (modification), `snapshot` (suppression), `context` (ce qui sert à
// l'affichage et à la catégorie : mode d'une transaction, total, secteur, appareil d'une connexion…). `v` est la version du
// contrat. Aucune limite de longueur (décidé le 21/11/2026).
export type AuditDataJson = {
  v: number
  input?: Record<string, AuditValueJson>
  changes?: AuditChangeJson[]
  snapshot?: Record<string, AuditValueJson>
  context?: Record<string, AuditValueJson>
}

// Journal d'audit : une ligne par action faite dans l'application, et par élément pour une action groupée (connexion,
// vente conclue, bien modifié, client supprimé…). On n'y écrit que, on ne le réécrit jamais : ni `updatedAt`, ni
// suppression douce. **Seule exception** : la reprise des locations et ventes de la V1 (`features/imports/`) réécrit la ligne
// `transaction.created` d'une transaction qu'elle a déjà reprise (auteur, date, saisie), pour qu'une relance ne la double pas.
//
// L'auteur est la **fiche** de l'employé, pas son compte : la fiche survit à un compte supprimé (elle est archivée),
// l'historique garde donc son auteur. Null pour une action sans employé (seed, reprise de la V1 hors locations et ventes : celles-ci
// ont pour auteur leur vendeur, et pour date celle de leur création dans la V1).
// `action` est une clé du catalogue d'audit défini dans le code (`client.updated`) ; `resource` et `category` rangent la
// ligne (le filtre fin, et les familles de la page : vente, location, bien, client, compte, équipe, agence).
// La cible (`targetId`) est une copie d'identifiant, **sans clé étrangère** : l'élément peut être supprimé, le journal le
// garde ; `targetLabel` est son nom **à l'instant de l'action**, jamais relu.
// `searchText` est calculé à l'écriture (nom de la cible, noms des références, appareil d'une connexion) : la recherche
// fait un ILIKE dessus. L'auteur n'y figure pas, il se cherche par jointure sur sa fiche.
// `batchId` est partagé par les lignes d'une même action groupée (null pour une action sur un seul élément).
// Les textes affichés (titre, résumé) ne sont pas stockés : ils se calculent à la lecture depuis `action` et `data`.
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    authorId: text("author_id").references(() => employees.id, {
      onDelete: "restrict",
    }),
    action: text("action").notNull(),
    resource: text("resource").notNull(),
    category: text("category").notNull(),
    targetId: text("target_id"),
    targetLabel: text("target_label"),
    searchText: text("search_text").notNull().default(""),
    batchId: text("batch_id"),
    data: jsonb("data").$type<AuditDataJson>().notNull().default({ v: 1 }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    // « Mes activités » : les actions d'un employé, les plus récentes d'abord.
    index("audit_logs_author_created_idx").on(table.authorId, table.createdAt),
    // Le journal de l'agence, par date, et filtré par catégorie.
    index("audit_logs_created_idx").on(table.createdAt),
    index("audit_logs_category_created_idx").on(
      table.category,
      table.createdAt
    ),
    // L'historique d'une fiche (un client, un bien), et la dernière ligne d'une cible (le bouton « Restaurer »).
    index("audit_logs_target_idx").on(
      table.resource,
      table.targetId,
      table.createdAt
    ),
    // Les lignes d'un lot.
    index("audit_logs_batch_idx")
      .on(table.batchId)
      .where(sql`${table.batchId} is not null`),
  ]
)

export type AuditLogsSqlInfer = typeof auditLogs.$inferSelect
export type AuditLogsSqlInsert = typeof auditLogs.$inferInsert
