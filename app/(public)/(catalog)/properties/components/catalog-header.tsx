import { Eyebrow } from "@/app/(public)/catalog/components/eyebrow"
import { CATALOG } from "@/constants/catalog"

const TEXTS = CATALOG.properties

// L'en-tête du catalogue (`snqcZ`, maquette `cD4Ck`) : à gauche l'eyebrow « Le catalogue » et le titre en deux tons
// (`zJE3Y`, 52 px léger puis 54 px moyen, or, italique, comme `SectionHeader`), à droite le compteur (`OLBEH`).
//
// C'est le seul `h1` de la page : ses deux moitiés sont séparées par une vraie espace, son nom accessible est « Tous nos
// Biens ». **Immobile** pour l'instant : la cascade d'entrée (eyebrow, titre, compteur) est laissée à `animation-expert`,
// chaque élément est un enfant direct à animer.
export function CatalogHeader({ count }: { count: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-col items-start gap-4.5">
        <Eyebrow rule="left">{TEXTS.eyebrow}</Eyebrow>
        <h1 className="flex flex-wrap items-end gap-x-4 font-lux text-lux-cream">
          <span className="text-[40px] leading-[1.1] font-light sm:text-[52px]">
            {TEXTS.title}
          </span>{" "}
          <span className="text-[42px] leading-[1.1] font-medium text-lux-gold italic sm:text-[54px]">
            {TEXTS.accent}
          </span>
        </h1>
      </div>
      {count}
    </header>
  )
}

// Le compteur de l'en-tête (`OLBEH`) : le nombre de biens en grand (Cormorant, or), son unité, puis « dont 28
// disponibles ». Les deux suivent les filtres appliqués (le `total` et l'`availableTotal` de la liste). Avant les
// premières données (préchargement raté), deux barres à leur place : l'en-tête ne saute pas à leur arrivée.
//
// Pas de région `aria-live` ici : le pied de liste (`CatalogScrollStatus`) annonce déjà les résultats.
export function CatalogCount({
  total,
  availableTotal,
  ready,
}: {
  total: number
  availableTotal: number
  ready: boolean
}) {
  if (!ready) {
    return (
      <div aria-hidden className="flex flex-col gap-2 lg:items-end">
        <div className="h-10 w-28 animate-pulse rounded-xs bg-lux-surface-1 motion-reduce:animate-none" />
        <div className="h-3.5 w-36 animate-pulse rounded-xs bg-lux-surface-1 motion-reduce:animate-none" />
      </div>
    )
  }

  return (
    // Lu d'un seul tenant : « 41 biens dont 28 disponibles ».
    <p className="flex flex-col gap-1.5 lg:items-end lg:pb-2 lg:text-right">
      <span className="flex items-baseline gap-2.5 lg:justify-end">
        <span
          data-catalog-count
          className="font-lux text-[44px] leading-none font-light text-lux-gold tabular-nums"
        >
          {total}
        </span>{" "}
        <span className="font-lux-body text-[11px] tracking-[0.32em] text-lux-text-soft uppercase">
          {TEXTS.count.unit(total)}
        </span>
      </span>{" "}
      <span className="font-lux-body text-[12.5px] text-lux-muted">
        {TEXTS.count.available(availableTotal)}
      </span>
    </p>
  )
}
