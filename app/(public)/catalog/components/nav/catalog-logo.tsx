import Image from "next/image"
import Link from "next/link"
import { cn } from "cn"

import { APP_PAGES } from "@/core/page-and-routes"

// Le logo du catalogue public, lien vers l'accueil : celui de la navbar du haut (`GlassNavbar`) et celui de la barre du
// haut mobile (`MobileNavbar`), qui ne diffèrent que par la hauteur (`className`, `h-9` par défaut).
// `public/logo.png` : blanc et or sur fond transparent, 755×390. La hauteur est fixe, la largeur suit le ratio.
export function CatalogLogo({ className }: { className?: string }) {
  return (
    <Link
      href={APP_PAGES.catalog.path}
      aria-label="Dynasty 8 — Accueil"
      className="flex items-center"
    >
      <Image
        src="/logo.png"
        alt=""
        width={755}
        height={390}
        priority
        className={cn("h-9 w-auto", className)}
      />
    </Link>
  )
}
