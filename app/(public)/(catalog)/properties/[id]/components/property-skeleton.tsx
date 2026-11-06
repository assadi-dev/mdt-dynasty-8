const BLOCK =
  "animate-pulse rounded-xs bg-lux-surface-1 motion-reduce:animate-none"

// La fiche en attente (rare : `page.tsx` la précharge côté serveur ; seulement si ce préchargement a raté) : le nom, son
// état, l'adresse et la galerie à leur place, pour que rien ne saute à l'arrivée de la fiche.
export function PropertySkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-8 lg:gap-10">
      <div aria-hidden className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center gap-5">
          <div className={`${BLOCK} h-10 w-3/4 max-w-md sm:h-13`} />
          <div className={`${BLOCK} h-8 w-32 rounded-full`} />
        </div>
        <div className={`${BLOCK} h-4 w-1/2 max-w-sm`} />
      </div>
      <div
        aria-hidden
        className={`${BLOCK} aspect-[4/3] w-full rounded-lg sm:aspect-[16/10]`}
      />
    </div>
  )
}
