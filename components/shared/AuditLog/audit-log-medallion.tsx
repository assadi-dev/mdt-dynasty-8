import { cn } from "@/lib/utils"

import { categoryMetaOf, isDeletion } from "./audit-log-meta"

// Le médaillon d'une ligne du journal : l'icône de sa catégorie sur une pastille or (action métier), neutre (compte, équipe,
// agence) ou **rouge** (une suppression). Décoratif : le titre de la ligne dit déjà de quoi il s'agit. Partagé par le fil
// (« Mes activités », mobile de la page admin), le tableau et la fenêtre de détail de la page admin.
export function AuditLogMedallion({
  category,
  action,
  className,
}: {
  category: string
  action: string
  className?: string
}) {
  const { icon: Icon, business } = categoryMetaOf(category)
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-lg",
        isDeletion(action)
          ? "bg-lux-alert/16 text-lux-alert-soft"
          : business
            ? "bg-lux-gold/16 text-lux-gold"
            : "bg-lux-cream/8 text-lux-text-nav",
        className
      )}
    >
      <Icon className="size-4" />
    </span>
  )
}
