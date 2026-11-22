import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { AUDIT_LOG } from "@/constants/audit-log"
import type { AuditLog } from "@/features/audit/dto/schema"
import { toFullName } from "@/lib/full-name"

import {
  AuditLogActionCell,
  AuditLogAuthorCell,
  AuditLogCategoryCell,
  AuditLogDateCell,
} from "./audit-log-cells"

const helper = createDataTableColumnHelper<AuditLog>()

// Les colonnes de la maquette du journal : Date (tri par défaut, la plus récente d'abord), Auteur, Action, Catégorie. L'id d'une colonne
// triable est un champ de `AUDIT_LOG_SORT_FIELDS` : « Date » se trie par `createdAt`, « Auteur » par le nom de l'auteur (`author`),
// « Action » par la clé de l'action (`action`). Auteur et Catégorie se masquent par « Colonnes » ; Date et Action restent toujours.
// Le journal est en lecture seule : pas de menu d'actions de ligne, une ligne ouvre son détail.
export const auditLogColumns = helper.columns([
  helper.accessor("createdAt", {
    id: "createdAt",
    header: AUDIT_LOG.column.date,
    enableHiding: false,
    meta: {
      label: AUDIT_LOG.column.date,
      locked: true,
      cellClassName: "w-32",
    },
    cell: ({ getValue }) => <AuditLogDateCell date={getValue()} />,
  }),
  // Une colonne sans accesseur (`display`) ne se trie pas : l'accesseur donne le nom que l'API trie (nom puis prénom de l'auteur).
  helper.accessor((log) => (log.author ? toFullName(log.author) : ""), {
    id: "author",
    header: AUDIT_LOG.column.author,
    meta: { label: AUDIT_LOG.column.author, cellClassName: "min-w-[200px]" },
    cell: ({ row }) => <AuditLogAuthorCell author={row.original.author} />,
  }),
  helper.accessor("action", {
    id: "action",
    header: AUDIT_LOG.column.action,
    enableHiding: false,
    meta: { label: AUDIT_LOG.column.action, locked: true },
    cell: ({ row }) => <AuditLogActionCell log={row.original} />,
  }),
  helper.accessor("category", {
    id: "category",
    header: AUDIT_LOG.column.category,
    meta: { label: AUDIT_LOG.column.category },
    cell: ({ row }) => (
      <AuditLogCategoryCell category={row.original.category} />
    ),
  }),
])
