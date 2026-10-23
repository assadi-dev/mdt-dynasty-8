import { PlusIcon } from "lucide-react"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { PROPERTY } from "@/constants/property"
import { APP_PAGES } from "@/core/page-and-routes"
import { cn } from "@/lib/utils"

// « Ajouter » (maquette : or plein, le seul de la page), tout à droite de la barre d'outils des deux vues. C'est
// un lien (il change de page), pas un bouton : `buttonVariants` donne à un `Link` l'aspect d'un `Button`. On
// n'écrit pas `<Button render={<Link />}>` : Base UI pose `role="button"` sur le bouton, ce qui masquerait le
// rôle « lien » de l'ancre (cf. https://ui.shadcn.com/docs/components/base/button#as-link).
export function PropertyAddLink({ className }: { className?: string }) {
  return (
    <Link
      href={APP_PAGES.propertiesEditor.path}
      aria-label={PROPERTY.button.createLabel}
      className={buttonVariants({
        className: cn(
          "h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold max-sm:w-full",
          className
        ),
      })}
    >
      <PlusIcon aria-hidden="true" className="size-4" />
      {PROPERTY.button.create}
    </Link>
  )
}
