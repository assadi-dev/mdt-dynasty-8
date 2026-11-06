const BLOCK =
  "animate-pulse rounded-xs bg-lux-surface-1 motion-reduce:animate-none"

// La fiche en attente (rare : `page.tsx` la précharge côté serveur ; seulement si ce préchargement a raté) : le nom,
// l'accroche, les pastilles et la galerie à leur place, pour que rien ne saute à l'arrivée de la fiche.
export function PropertySkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-8 lg:gap-10">
      <div aria-hidden className="flex flex-col gap-4.5">
        <div className={`${BLOCK} h-3 w-32`} />
        <div className={`${BLOCK} h-12 w-3/4 max-w-xl sm:h-14`} />
        <div className={`${BLOCK} h-4 w-1/2 max-w-sm`} />
        <div className="flex gap-2.5">
          <div className={`${BLOCK} h-8 w-28 rounded-full`} />
          <div className={`${BLOCK} h-8 w-24 rounded-full`} />
        </div>
      </div>
      <div
        aria-hidden
        className={`${BLOCK} aspect-[4/3] w-full rounded-lg sm:aspect-[16/10]`}
      />
    </div>
  )
}
