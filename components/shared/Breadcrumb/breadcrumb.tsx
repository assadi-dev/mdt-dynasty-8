import { cn } from "cn"
import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { Fragment } from "react"

export type BreadcrumbItem = {
  label: string
  // Absent : simple étiquette (ex. un groupe de menu qui n'a pas de page à lui).
  href?: string
}

type BreadcrumbProps = {
  // Du plus haut niveau à la page courante. Le dernier élément est la page courante :
  // il n'est jamais un lien.
  items: BreadcrumbItem[]
  className?: string
}

// Fil d'Ariane unique de l'app (maquette : 11 px, séparateur chevron). Il ne sait rien
// des routes : l'appelant fournit les niveaux. Sur petit écran, les niveaux parents
// gardent leur largeur et la page courante se tronque.
export function Breadcrumb({ items, className }: BreadcrumbProps) {
  if (items.length === 0) return null

  return (
    <nav aria-label="Fil d'Ariane" className={cn("min-w-0", className)}>
      <ol className="flex items-center gap-1.5 text-[11px] whitespace-nowrap">
        {items.map((item, index) => {
          const current = index === items.length - 1
          return (
            <Fragment key={`${index}-${item.label}`}>
              {index > 0 ? (
                <li aria-hidden="true" className="shrink-0">
                  <ChevronRight className="size-2.5 text-muted-foreground" />
                </li>
              ) : null}
              <li className={cn("flex", current ? "min-w-0" : "shrink-0")}>
                {current ? (
                  <span
                    aria-current="page"
                    className="truncate font-semibold text-foreground"
                  >
                    {item.label}
                  </span>
                ) : item.href ? (
                  <Link
                    href={item.href}
                    className="rounded-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="font-medium text-muted-foreground">
                    {item.label}
                  </span>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
