import { cn } from "cn"

import { Eyebrow } from "./eyebrow"

type SectionHeaderProps = {
  eyebrow: string
  // Première moitié du titre (Cormorant normal), puis `accent` (or, italique, un cran plus grand).
  title: string
  accent: string
  subtitle?: string
  // `center` : deux filets autour de l'eyebrow (Sélection) ; `start` : un filet à gauche (Galerie, Décorateurs).
  align?: "center" | "start"
  className?: string
}

// L'en-tête répété par chaque section de l'accueil (cf. maquette/decisions/accueil-catalogue.md §5) : eyebrow, titre
// en deux tons et sous-titre facultatif. Le titre est un `h2` ; ses deux moitiés sont séparées par une vraie
// espace, pour que son nom accessible soit « Nos Biens d'Exception » et non « Nos Biensd'Exception ».
export function SectionHeader({
  eyebrow,
  title,
  accent,
  subtitle,
  align = "center",
  className,
}: SectionHeaderProps) {
  const centered = align === "center"

  return (
    <header
      className={cn(
        "flex flex-col gap-4.5",
        centered ? "items-center text-center" : "items-start text-left",
        className
      )}
    >
      <Eyebrow rule={centered ? "both" : "left"}>{eyebrow}</Eyebrow>
      <h2
        className={cn(
          "flex flex-wrap items-end gap-x-4 font-lux text-lux-cream",
          centered && "justify-center"
        )}
      >
        <span className="text-[38px] leading-[1.1] font-normal sm:text-[54px]">
          {title}
        </span>{" "}
        <span className="text-[40px] leading-[1.1] font-medium text-lux-gold italic sm:text-[56px]">
          {accent}
        </span>
      </h2>
      {subtitle && (
        <p className="max-w-[580px] font-lux-body text-[14.5px] leading-[1.7] text-lux-muted">
          {subtitle}
        </p>
      )}
    </header>
  )
}
