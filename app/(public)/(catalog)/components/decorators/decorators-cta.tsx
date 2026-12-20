import { cn } from "cn"
import { ArrowRight } from "lucide-react"
import Link from "next/link"

import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"

// « Voir les décorateurs » vers `/decorators`. La section « Les signatures » le pose à deux endroits, dont un seul est
// affiché selon la largeur : à côté des flèches à partir de 380 px, sous le carrousel en dessous.
export function DecoratorsCta({ className }: { className?: string }) {
  return (
    <Link
      href={APP_PAGES.catalogDecorators.path}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-full bg-primary px-7.5 py-4 font-lux-body text-[13px] font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-soft focus-visible:shadow-lux-focus focus-visible:outline-none",
        className
      )}
    >
      {CATALOG.decorators.cta}
      <ArrowRight aria-hidden className="size-3.5" />
    </Link>
  )
}
