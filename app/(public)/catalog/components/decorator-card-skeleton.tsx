import { cn } from "cn"

const BLOCK =
  "animate-pulse rounded-md bg-lux-surface-1 motion-reduce:animate-none"

// La place d'une `DecoratorCard` qui charge, **à ses dimensions** (portrait au même ratio, nom, style) : rien ne bouge quand
// le décorateur arrive. Même largeur par défaut que la carte (250 px) ; `className` la règle comme pour elle. Partagée par le
// carrousel de l'accueil et la grille de `/decorators`. Pas de spinner (`decisions/loader-spinner.md`).
export function DecoratorCardSkeleton({
  className = "w-62.5",
}: {
  className?: string
}) {
  return (
    <div aria-hidden className={cn("flex flex-col gap-4", className)}>
      <div className={cn(BLOCK, "aspect-250/340 w-full")} />
      <div className="flex flex-col gap-1.5">
        <div className={cn(BLOCK, "h-6.25 w-[64%]")} />
        <div className={cn(BLOCK, "h-4.5 w-[51%]")} />
      </div>
    </div>
  )
}
