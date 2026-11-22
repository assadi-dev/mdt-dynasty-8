import {
  ArchiveRestoreIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  ZapIcon,
  type LucideIcon,
} from "lucide-react"

import { PersonAvatar } from "@/components/shared/Avatars/person-avatar"
import {
  feedItemTitle,
  type AuditLogFeedItem,
} from "@/components/shared/AuditLog/audit-log-feed"
import {
  actionTypeOf,
  categoryMetaOf,
  type AuditActionType,
} from "@/components/shared/AuditLog/audit-log-meta"
import { AuditLogMedallion } from "@/components/shared/AuditLog/audit-log-medallion"
import { AUDIT_LOG } from "@/constants/audit-log"
import type { AuditLog } from "@/features/audit/dto/schema"
import { formatAmount } from "@/lib/audit-log-format"
import { formatTime } from "@/lib/date-format"
import { toFullName, toInitials } from "@/lib/full-name"
import { cn } from "@/lib/utils"

import { formatLogDate } from "../../services/audit-logs.utils"

// La date de l'action, jj-mm-aaaa, et l'heure dessous.
export function AuditLogDateCell({ date }: { date: Date }) {
  return (
    <div className="flex flex-col gap-0.5 tabular-nums">
      <span className="text-[13px] text-foreground">{formatLogDate(date)}</span>
      <span className="text-[11.5px] text-fg-2">
        {formatTime(date)}
      </span>
    </div>
  )
}

// L'auteur : avatar (la photo de la fiche, le monogramme sinon), « Prénom Nom » et son grade dessous. Une action sans employé (le seed,
// la reprise de la V1) est « Système ».
export function AuditLogAuthorCell({ author }: { author: AuditLog["author"] }) {
  if (!author) {
    return (
      <span className="text-[13px] text-fg-2">{AUDIT_LOG.system}</span>
    )
  }
  return (
    <div className="flex min-w-0 items-center gap-3">
      <PersonAvatar src={author.photoUrl} initials={toInitials(author)} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13px] font-semibold text-foreground">
          {toFullName(author)}
        </span>
        {author.role ? (
          <span className="truncate text-[11.5px] text-fg-2">
            {author.role}
          </span>
        ) : null}
      </div>
    </div>
  )
}

const PILL =
  "inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] leading-none font-semibold"

// Le montant d'une vente ou d'une location, à droite de la ligne d'action : pastille or, « / jour » pour une location. Les autres
// lignes n'ont rien : le type d'action (création, suppression…) a sa colonne.
export function AuditLogTag({ log }: { log: AuditLogFeedItem }) {
  if (log.amount === null) return null
  return (
    <span className={`${PILL} bg-primary/16 text-gold-soft`}>
      {formatAmount(log.amount, log.commercialMode === "rental")}
    </span>
  )
}

// Le badge de chaque type d'action : l'icône et la couleur disent la nature de l'action d'un coup d'œil (création en vert, modification
// en or, suppression en rouge, restauration et événement en neutre).
const TYPE_BADGE: Record<
  AuditActionType,
  { icon: LucideIcon; className: string }
> = {
  created: {
    icon: PlusIcon,
    className: "border-success/30 bg-success/12 text-success-text",
  },
  updated: {
    icon: PencilIcon,
    className: "border-primary/30 bg-primary/12 text-gold-soft",
  },
  deleted: {
    icon: Trash2Icon,
    className: "border-danger-text/30 bg-danger/16 text-danger-text",
  },
  restored: {
    icon: ArchiveRestoreIcon,
    className: "border-foreground/20 bg-foreground/8 text-foreground",
  },
  event: {
    icon: ZapIcon,
    className: "border-foreground/12 text-fg-2",
  },
}

// Le type de l'action, en badge : « Création », « Modification », « Suppression », « Restauration », ou « Événement » (connexion, mot
// de passe, déconnexion…). Lu sur la clé de l'action (`client.created`).
export function AuditLogTypeBadge({ action }: { action: string }) {
  const type = actionTypeOf(action)
  const { icon: Icon, className } = TYPE_BADGE[type]
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-[3px] text-[11px] leading-none font-semibold",
        className
      )}
    >
      <Icon aria-hidden="true" className="size-3" />
      {AUDIT_LOG.type[type]}
    </span>
  )
}

// L'action : le médaillon de sa catégorie (rouge pour une suppression), « Libellé — cible » (la cible telle qu'elle était à l'instant
// de l'action), le résumé dessous (les champs modifiés), puis le montant ou l'étiquette.
export function AuditLogActionCell({ log }: { log: AuditLog }) {
  return (
    <div className="flex min-w-[300px] items-center gap-3">
      <AuditLogMedallion category={log.category} action={log.action} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[13px] font-semibold text-foreground">
          {feedItemTitle(log)}
        </span>
        {log.summary ? (
          <span className="truncate text-[11.5px] text-fg-2">
            {log.summary}
          </span>
        ) : null}
      </div>
      <AuditLogTag log={log} />
    </div>
  )
}

// La famille de l'action, en pastille (« Ventes », « Compte »…).
export function AuditLogCategoryCell({ category }: { category: string }) {
  const { icon: Icon, label } = categoryMetaOf(category)
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-foreground/12 px-2 py-[3px] text-[11px] leading-none font-semibold text-fg-2">
      <Icon aria-hidden="true" className="size-3" />
      {label}
    </span>
  )
}
