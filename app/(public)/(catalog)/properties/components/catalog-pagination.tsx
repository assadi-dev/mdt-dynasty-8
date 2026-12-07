import { cn } from "cn"
import Link from "next/link"

import { CATALOG } from "@/constants/catalog"

import { toCatalogPagePath } from "../services/catalog-properties.utils"

const TEXTS = CATALOG.properties.pages

// Les liens vers chaque page du catalogue, **sous** le compteur du défilement infini (cf. decisions/referencement.md). Un
// moteur de recherche ne fait pas défiler : sans eux, il ne voit que les premiers biens. Un visiteur, lui, ne les atteint
// qu'une fois tout chargé : la liste reste celle de la maquette (pas de pagination au fil des cartes).
export function CatalogPagination({
  current,
  pageCount,
}: {
  current: number
  pageCount: number
}) {
  return (
    <nav aria-label={TEXTS.label}>
      <ul className="flex flex-wrap justify-center gap-2">
        {Array.from({ length: pageCount }, (_, index) => index + 1).map(
          (page) => (
            <li key={page}>
              <Link
                href={toCatalogPagePath(page)}
                // Pas de préchargement : dix pages partiraient d'un coup à l'arrivée en bas.
                prefetch={false}
                aria-label={TEXTS.page(page)}
                aria-current={page === current ? "page" : undefined}
                className={cn(
                  "flex size-9 items-center justify-center rounded-full border font-lux-body text-[12px] tabular-nums transition-colors focus-visible:shadow-lux-focus focus-visible:outline-none motion-reduce:transition-none",
                  page === current
                    ? "border-tint bg-tint/16 text-foreground"
                    : "border-transparent text-meta hover:border-line hover:text-foreground"
                )}
              >
                {page}
              </Link>
            </li>
          )
        )}
      </ul>
    </nav>
  )
}
