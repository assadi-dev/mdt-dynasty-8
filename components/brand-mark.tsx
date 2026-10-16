import Image from "next/image"

// Logo du projet (`public/logo.png`, 755×390) dans un médaillon circulaire : le cercle fait
// 112 px, le logo 80 px de large (diagonale ≈ 90 px) pour rester entièrement dans le disque.
// Les attributs `data-*` sont les prises de `IntroStage` (entrée du médaillon, du logo et
// pulsation du halo) ; l'état initial `opacity-0` évite le flash avant l'hydratation.
export function BrandMark() {
  return (
    <div
      data-intro="logo"
      className="relative flex size-28 items-center justify-center rounded-full border border-lux-gold/30 bg-lux-ink-deep opacity-0 shadow-lux-gold"
    >
      <span
        data-halo
        aria-hidden
        className="pointer-events-none absolute -inset-px rounded-full border border-lux-gold/50 opacity-0"
      />
      <Image
        data-logo-mark
        src="/logo.png"
        alt="Dynasty 8"
        width={755}
        height={390}
        preload
        className="h-auto w-20"
      />
    </div>
  )
}
