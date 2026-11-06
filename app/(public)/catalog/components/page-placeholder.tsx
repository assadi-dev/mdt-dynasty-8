import { cn } from "cn"
import { Eyebrow } from "./eyebrow"

// Une page du catalogue public qui n'est pas encore construite : une eyebrow, un titre en deux tons, un texte, centrés
// sur toute la hauteur de l'écran (la navbar flottante et le pied de page viennent du layout `(catalog)`). Partagée par
// `/properties` et `/properties/[id]`, qui n'ont que leurs textes de différent : le jour où l'une est construite, elle
// quitte ce composant sans que l'autre ne bouge.
export function PagePlaceholder({
  eyebrow,
  title,
  accent,
  description,
  classNames,
}: {
  eyebrow: string
  title: string
  accent: string
  description: string
  classNames?: {
    main: string
  }
}) {
  return (
    <main
      className={cn(
        "flex min-h-svh flex-col items-center justify-center gap-6 bg-lux-ink px-6 pt-40 pb-32 text-center",
        classNames?.main
      )}
    >
      <Eyebrow rule="both">{eyebrow}</Eyebrow>
      <h1 className="flex flex-wrap justify-center gap-x-4 font-lux text-lux-cream">
        <span className="text-[44px] leading-[1.1] font-normal sm:text-[64px]">
          {title}
        </span>
        <span className="text-[46px] leading-[1.1] font-medium text-lux-gold italic sm:text-[66px]">
          {accent}
        </span>
      </h1>
      <p className="max-w-[520px] font-lux-body text-[14.5px] leading-[1.7] text-lux-muted">
        {description}
      </p>
    </main>
  )
}
