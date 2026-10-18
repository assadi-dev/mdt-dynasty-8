import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { showUserInitials } from "@/lib/user-session"

import { ModalMediaHeader } from "./modal-media-header"

// En-tête de fenêtre d'une personne : son avatar à gauche, puis le titre et la description, à
// passer au `header` de `CustomFormModalContent`. L'avatar affiche la photo `src` ; sans `src`
// (ou tant qu'elle charge, ou si elle échoue), les initiales de `fullName` la remplacent.
// `fullName` nomme aussi l'avatar pour les technologies d'assistance. `initials` remplace celles
// que `fullName` donne, pour une fiche qui sait mieux les composer (un prénom en deux mots :
// « Joseph Merlin » + « Gates » → JG, pas JM) et les garder identiques à celles de sa carte.
export function AvatarModalHeader({
  fullName,
  initials,
  src,
  title,
  description,
}: {
  fullName: string
  initials?: string
  src?: string | null
  title: string
  description?: React.ReactNode
}) {
  return (
    <ModalMediaHeader
      media={
        <Avatar role="img" aria-label={fullName} className="size-12">
          {src ? <AvatarImage src={src} alt="" /> : null}
          <AvatarFallback className="bg-lux-gold/16 text-base font-semibold text-lux-gold">
            {initials ?? showUserInitials(fullName)}
          </AvatarFallback>
        </Avatar>
      }
      title={title}
      description={description}
    />
  )
}
