import { cn } from "cn"

// La place d'une `PropertyGalleryCard` qui charge, **à ses dimensions exactes** (400 px de haut, la largeur de sa
// colonne, rayon 8) : la grille ne bouge pas quand le bien arrive. Pas de spinner (`decisions/loader-spinner.md`). Le
// pulse est coupé en mouvement réduit (`motion-reduce:`). Partagée par la Galerie de l'accueil et le catalogue complet.
export function PropertyGalleryCardSkeleton({
  className,
}: {
  className?: string
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "h-100 animate-pulse rounded-lg bg-lux-surface-1 motion-reduce:animate-none",
        className
      )}
    />
  )
}
