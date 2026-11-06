import { Eyebrow } from "@/app/(public)/catalog/components/eyebrow"

// L'en-tête d'une section de la fiche (Description, Localisation, Biens similaires) : l'eyebrow, puis un `h2` en deux tons
// comme les sections de l'accueil (`SectionHeader`), un cran plus petit : la fiche en enchaîne plusieurs sous le nom du
// bien. Les deux moitiés sont séparées par une vraie espace (nom accessible « À propos du bien »). Purement visuel :
// aucune donnée, aucun état ; chaque section le pose elle-même. Immobile (mouvement laissé à `animation-expert`).
export function PropertySectionHeading({
  id,
  eyebrow,
  title,
  accent,
}: {
  // L'id du `h2`, que la section référence (`aria-labelledby`).
  id: string
  eyebrow: string
  title: string
  accent: string
}) {
  return (
    <header data-catalog-heading className="flex flex-col items-start gap-4">
      <Eyebrow rule="left">{eyebrow}</Eyebrow>
      <h2
        id={id}
        className="flex flex-wrap items-end gap-x-3 font-lux text-lux-cream"
      >
        <span className="text-[30px] leading-[1.1] font-normal sm:text-[38px]">
          {title}
        </span>{" "}
        <span className="text-[32px] leading-[1.1] font-medium text-lux-gold italic sm:text-[40px]">
          {accent}
        </span>
      </h2>
    </header>
  )
}
