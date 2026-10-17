import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

import type { ModalTone } from "./modal-header"
import { ModalMediaHeader } from "./modal-media-header"

// Couleurs du médaillon : or pour une fenêtre ordinaire, rouge pour une alerte.
const BADGE_TONE_CLASS = {
  default: "bg-lux-gold/16 text-lux-gold",
  destructive: "bg-lux-alert-strong/16 text-lux-alert-soft",
} satisfies Record<ModalTone, string>

// En-tête de fenêtre générique : une icône dans un médaillon à gauche (même emprise que
// l'avatar de `AvatarModalHeader`), puis le titre et la description. À passer au `header` de
// `CustomFormModalContent`. Pour une simple icône sur la ligne du titre, `icon` de
// `FormModalContent` suffit.
export function IconModalHeader({
  icon: Icon,
  tone = "default",
  title,
  description,
}: {
  icon: LucideIcon
  tone?: ModalTone
  title: string
  description?: React.ReactNode
}) {
  return (
    <ModalMediaHeader
      media={
        // Décoratif : le titre dit déjà de quoi il s'agit.
        <span
          data-slot="modal-icon-badge"
          aria-hidden
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-full",
            BADGE_TONE_CLASS[tone]
          )}
        >
          <Icon className="size-6" />
        </span>
      }
      title={title}
      description={description}
    />
  )
}
