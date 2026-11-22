import type { LucideIcon } from "lucide-react"

import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

export type ModalTone = "default" | "destructive"

// Couleur de l'icône : or pour une fenêtre ordinaire, rouge pour une alerte.
const ICON_TONE_CLASS = {
  default: "text-gold",
  destructive: "text-danger-text",
} satisfies Record<ModalTone, string>

// Titre et description d'une fenêtre, reliés à elle pour les technologies d'assistance. Une
// `icon` (composant `lucide-react`) s'affiche à gauche du titre, sur sa ligne ; `tone` en règle
// la couleur. Commun au contenu « formulaire » et au contenu « confirmation ».
export function ModalHeader({
  title,
  description,
  icon: Icon,
  tone = "default",
}: {
  title: string
  description?: React.ReactNode
  icon?: LucideIcon
  tone?: ModalTone
}) {
  return (
    <DialogHeader>
      <DialogTitle className="flex items-center gap-2.5 text-base font-semibold text-foreground">
        {/* Décorative : le titre dit déjà de quoi il s'agit. */}
        {Icon ? (
          <Icon
            data-slot="modal-icon"
            aria-hidden
            className={cn("size-5 shrink-0", ICON_TONE_CLASS[tone])}
          />
        ) : null}
        {title}
      </DialogTitle>
      {description ? (
        <DialogDescription className="text-muted-foreground">
          {description}
        </DialogDescription>
      ) : null}
    </DialogHeader>
  )
}
