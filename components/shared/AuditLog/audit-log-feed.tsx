import { PersonAvatar } from "@/components/shared/Avatars/person-avatar"
import { formatAmount, groupByDay } from "@/lib/audit-log-format"
import { formatTime } from "@/lib/date-format"
import { toFullName, toInitials } from "@/lib/full-name"
import { cn } from "@/lib/utils"

import { categoryMetaOf, isDeletion } from "./audit-log-meta"

// Ce que le fil affiche d'une ligne du journal. La forme est la **vue** que les services d'audit rendent (`AuditLog`), décrite ici sans
// l'importer : un composant partagé n'importe rien de `features/`, TypeScript compare les formes.
export type AuditLogFeedItem = {
  id: string
  createdAt: Date
  action: string
  category: string
  // « Client modifié », « Vente ajoutée » : calculé par le service.
  title: string
  target: { label: string | null }
  // Une modification : les libellés des champs modifiés ; sinon `null`.
  summary: string | null
  commercialMode: "rental" | "sale" | null
  amount: number | null
  author?: {
    firstName: string
    lastName: string
    photoUrl: string | null
  } | null
}

// « Vente ajoutée — Mitch Crown · Eli House » : le titre, puis la cible **telle qu'elle était à l'instant de l'action**.
export const feedItemTitle = ({ title, target }: AuditLogFeedItem) =>
  target.label ? `${title} — ${target.label}` : title

// Le fil du journal, regroupé par jour (« Aujourd'hui », « Hier »…) : un médaillon de catégorie (rouge pour une suppression), le titre et
// la cible, le résumé, le montant d'une transaction, l'heure. Sert « Mes activités » et, sous `md`, la page admin (avec l'auteur).
export function AuditLogFeed({
  items,
  now,
  showAuthor = false,
  onSelect,
}: {
  items: AuditLogFeedItem[]
  // Le « maintenant » du regroupement (« Aujourd'hui »), pour les tests.
  now?: Date
  // La page admin montre qui a agi ; « Mes activités », jamais (c'est soi).
  showAuthor?: boolean
  // Une ligne qui s'ouvre (le détail de la page admin) devient un bouton.
  onSelect?: (item: AuditLogFeedItem) => void
}) {
  const days = groupByDay(items, (item) => item.createdAt, now)
  return (
    <>
      {days.map((day) => (
        <section key={day.key} aria-label={day.label}>
          <h3 className="mb-2 text-[11px] font-semibold tracking-widest text-lux-text-dim uppercase">
            {day.label}
          </h3>
          <ul className="flex flex-col divide-y divide-lux-cream/8">
            {day.items.map((item) => (
              <AuditLogFeedRow
                key={item.id}
                item={item}
                showAuthor={showAuthor}
                onSelect={onSelect}
              />
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

function AuditLogFeedRow({
  item,
  showAuthor,
  onSelect,
}: {
  item: AuditLogFeedItem
  showAuthor: boolean
  onSelect?: (item: AuditLogFeedItem) => void
}) {
  const { icon: Icon, business } = categoryMetaOf(item.category)
  const deletion = isDeletion(item.action)
  const author = showAuthor ? item.author : null
  const content = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-lg",
          deletion
            ? "bg-lux-alert/16 text-lux-alert-soft"
            : business
              ? "bg-lux-gold/16 text-lux-gold"
              : "bg-lux-cream/8 text-lux-text-nav"
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <p className="truncate text-sm font-medium text-lux-cream">
          {feedItemTitle(item)}
        </p>
        {item.summary || author ? (
          <p className="flex min-w-0 items-center gap-1.5 truncate text-xs text-lux-muted">
            {author ? (
              <>
                <PersonAvatar
                  className="size-4 shrink-0"
                  initials={toInitials(author)}
                  fallbackClassName="text-[7px]"
                  src={author.photoUrl}
                />
                <span className="truncate">{toFullName(author)}</span>
              </>
            ) : null}
            {author && item.summary ? <span aria-hidden="true">·</span> : null}
            {item.summary ? (
              <span className="truncate">{item.summary}</span>
            ) : null}
          </p>
        ) : null}
      </div>
      {item.amount !== null ? (
        <span className="hidden shrink-0 rounded-full bg-lux-gold/16 px-2.5 py-1 text-xs font-semibold text-lux-gold-soft sm:inline">
          {formatAmount(item.amount, item.commercialMode === "rental")}
        </span>
      ) : null}
      <time
        dateTime={item.createdAt.toISOString()}
        className="w-11 shrink-0 text-right text-xs text-lux-text-dim tabular-nums"
      >
        {formatTime(item.createdAt)}
      </time>
    </>
  )
  return (
    <li>
      {onSelect ? (
        <button
          type="button"
          onClick={() => onSelect(item)}
          className="flex w-full items-center gap-3 rounded-lg py-3 outline-none focus-visible:ring-2 focus-visible:ring-lux-gold/50"
        >
          {content}
        </button>
      ) : (
        <div className="flex items-center gap-3 py-3">{content}</div>
      )}
    </li>
  )
}
