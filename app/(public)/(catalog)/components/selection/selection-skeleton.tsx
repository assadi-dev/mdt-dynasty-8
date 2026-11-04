// Le squelette de la mosaïque, aux dimensions exactes des cartes (656 × 620, vignettes 330 / 266) : la page ne
// bouge pas quand les biens arrivent. Il n'apparaît qu'au premier chargement sans données préchargées.
const BLOCK = "animate-pulse rounded-lg bg-lux-surface-2"

export function SelectionSkeleton() {
  return (
    <div
      aria-hidden
      className="flex flex-col gap-6 lg:h-155 lg:flex-row"
    >
      <div className={`${BLOCK} h-120 sm:h-130 lg:h-full lg:w-1/2 lg:shrink-0`} />
      <div className="grid gap-6 md:grid-cols-2 lg:h-full lg:flex-1">
        <div className="flex flex-col gap-6 lg:h-full">
          <div className={`${BLOCK} h-70 lg:h-auto lg:flex-[330_1_0%]`} />
          <div className={`${BLOCK} h-70 lg:h-auto lg:flex-[266_1_0%]`} />
        </div>
        <div className="flex flex-col gap-6 lg:h-full">
          <div className={`${BLOCK} h-70 lg:h-auto lg:flex-[266_1_0%]`} />
          <div className={`${BLOCK} h-70 lg:h-auto lg:flex-[330_1_0%]`} />
        </div>
      </div>
    </div>
  )
}
