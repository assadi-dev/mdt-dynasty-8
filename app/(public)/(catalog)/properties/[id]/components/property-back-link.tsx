import { ChevronLeft } from "lucide-react"
import Link from "next/link"

import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"

// Le retour au catalogue, en haut de la fiche (maquette `HJoQI`) : un chevron et un texte discret, au-dessus du nom.
export function PropertyBackLink() {
  return (
    <Link
      href={APP_PAGES.catalogProperties.path}
      className="inline-flex w-fit items-center gap-2.5 rounded-xs font-lux-body text-[13.5px] text-lux-text-soft transition-colors hover:text-lux-cream focus-visible:shadow-lux-focus focus-visible:outline-none"
    >
      <ChevronLeft aria-hidden className="size-4" />
      {CATALOG.property.back}
    </Link>
  )
}
