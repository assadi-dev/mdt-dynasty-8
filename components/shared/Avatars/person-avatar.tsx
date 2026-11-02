import { cn } from "cn"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

// L'avatar d'une personne (employé, compte) : sa photo quand on en a une, **ses initiales sinon** (sans photo,
// pendant le chargement, ou si l'image échoue : `Avatar` de Base UI), le tout dans un cadre or fin. Le cadre
// entoure les deux : l'avatar ne change pas de taille quand la photo arrive. Sur une photo, des primitives
// avec alpha, pas `border-border` (cf. CLAUDE.md « Design »).
//  - `src` : l'adresse de la photo, `null` sans photo ; `initials` : le repli (`toInitials`) ;
//  - `className` : la taille (36 px par défaut) et ce qui entoure l'avatar ; `fallbackClassName` : la couleur
//    et la taille des initiales (or pâle sur fond or translucide par défaut).
// Décoratif : le nom de la personne est toujours écrit à côté.
export function PersonAvatar({
  src,
  initials,
  className,
  fallbackClassName,
}: {
  src?: string | null
  initials: string
  className?: string
  fallbackClassName?: string
}) {
  return (
    <Avatar
      aria-hidden="true"
      className={cn(
        "size-9 shrink-0 border border-lux-gold/50 after:hidden",
        className
      )}
    >
      {src ? <AvatarImage src={src} alt="" /> : null}
      <AvatarFallback
        className={cn(
          "bg-lux-gold/16 text-[12.5px] font-semibold text-lux-gold",
          fallbackClassName
        )}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  )
}
