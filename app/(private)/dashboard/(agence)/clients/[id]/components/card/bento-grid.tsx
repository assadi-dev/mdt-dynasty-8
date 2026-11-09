import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

// La grille bento de la maquette, commune aux contrats et aux documents : trois colonnes
// (`280px · 1fr · 280px`) sur grand écran, où la carte large occupe deux colonnes et la carte étroite une. Les
// rangées alternent : `[large, étroite]`, puis `[étroite, large]`, et ainsi de suite. Une seule `ul`, donc une
// vraie liste. Plus bas : deux colonnes égales (`md`), puis une.
export const BENTO_GRID =
  "grid gap-4 md:grid-cols-2 xl:grid-cols-[280px_minmax(0,1fr)_280px]"

// La place d'une carte dans la grille, selon son rang.
export function bentoPlacement(index: number) {
  const isFirstOfRow = index % 2 === 0
  const isEvenRow = Math.floor(index / 2) % 2 === 0
  if (isEvenRow) {
    return isFirstOfRow ? "xl:col-span-2 xl:col-start-1" : "xl:col-start-3"
  }
  return isFirstOfRow ? "xl:col-start-1" : "xl:col-span-2 xl:col-start-2"
}

// Une carte qui charge : la tuile d'icône et la pastille, un titre, une ligne, une valeur.
export function BentoCardSkeleton({ className }: { className: string }) {
  return (
    <li
      className={cn(
        "flex flex-col gap-3 rounded-[14px] border border-lux-cream/12 bg-lux-surface-1 p-[18px]",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <Skeleton className="size-[34px] rounded-[9px] bg-lux-cream/8" />
        <Skeleton className="h-5 w-16 rounded-full bg-lux-cream/8" />
      </div>
      <Skeleton className="h-4 w-3/4 bg-lux-cream/8" />
      <Skeleton className="h-3 w-1/2 bg-lux-cream/8" />
      <Skeleton className="h-6 w-1/4 bg-lux-cream/8" />
    </li>
  )
}
