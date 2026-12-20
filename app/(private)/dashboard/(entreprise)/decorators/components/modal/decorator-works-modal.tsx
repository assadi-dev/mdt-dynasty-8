"use client"

import { XIcon } from "lucide-react"

import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import { DECORATOR } from "@/constants/decorator"
import { MODAL } from "@/constants/modal"
import type { Decorator } from "@/features/decorators/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { useFetchDecoratorWorks } from "../../hooks/use-fetch-decorator-works"
import { DecoratorWorksMosaic } from "../card/decorator-works-mosaic"
import { DecoratorWorksHero } from "./decorator-works-hero"

// La fenêtre de la fiche : large (960 px), sans marge intérieure (l'affiche va jusqu'aux bords), sur la couleur de
// carte pour que le voile de l'affiche s'y fonde. En bas de l'écran sur mobile. Un clic à côté ne la ferme pas :
// elle se ferme par sa croix ou par Échap.
export const DECORATOR_WORKS_MODAL = {
  disablePointerDismissal: true,
  contentClassName: cn(
    MOBILE_SHEET_CLASS,
    "flex max-h-[calc(100dvh-3rem)] flex-col gap-0 overflow-hidden rounded-[18px] bg-card p-0 text-foreground max-sm:overflow-hidden max-sm:p-0 sm:max-w-[min(960px,calc(100%-3rem))]"
  ),
} as const

// La fiche « affiche de film » d'un décorateur et ses réalisations (`maquette/decisions/bo-decorateurs.md`). Elle
// suit le thème. `decorator` est la ligne de la liste, telle qu'à l'ouverture ; les images se lisent ici.
export function DecoratorWorksModal({ decorator }: { decorator: Decorator }) {
  const { close } = useModalController()
  const { data, error, refetch } = useFetchDecoratorWorks(decorator.id)

  return (
    <>
      {/* Posée sur l'image : un îlot encre (`dark`), lisible sur toute image. */}
      <button
        type="button"
        onClick={close}
        aria-label={MODAL.button.close}
        className="dark absolute top-3.5 right-3.5 z-10 grid size-[34px] cursor-pointer place-items-center rounded-full border border-foreground/22 bg-background/55 text-foreground backdrop-blur-sm outline-none focus-visible:shadow-lux-focus"
      >
        <XIcon aria-hidden="true" className="size-4" />
      </button>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <DecoratorWorksHero
          decorator={decorator}
          cover={data ? (data[0]?.url ?? null) : undefined}
        />
        <h3 className="px-[18px] pt-[18px] pb-3 text-xs font-bold tracking-[0.16em] uppercase md:px-8 md:pt-[22px] md:pb-3.5">
          {DECORATOR.works.title}
          <span className="ml-1.5 tracking-normal text-meta">
            {data ? data.length : decorator.worksCount}
          </span>
        </h3>
        <DecoratorWorksMosaic
          works={data}
          expectedCount={decorator.worksCount}
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    </>
  )
}
