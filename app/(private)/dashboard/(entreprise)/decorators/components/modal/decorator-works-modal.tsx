"use client"

import { ImagePlusIcon, XIcon } from "lucide-react"

import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import { Button } from "@/components/ui/button"
import { DECORATOR } from "@/constants/decorator"
import { MODAL } from "@/constants/modal"
import type { Decorator } from "@/features/decorators/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { useFetchDecoratorWorks } from "../../hooks/use-fetch-decorator-works"
import { DecoratorWorksMosaic } from "../card/decorator-works-mosaic"
import { DecoratorWorksHero } from "./decorator-works-hero"
import { DecoratorWorksManage } from "./decorator-works-manage"

type WorksView = "sheet" | "manage"

// La largeur et le placement de chaque vue ; le reste est commun. La fiche est large (960 px), sur la couleur de
// carte pour que le voile de l'affiche s'y fonde ; « Gérer les images » est plus étroite (820 px), et centrée **sans
// translation** : le glisser-déposer des vignettes (Swapy) compte celle de la fenêtre à chaque échange, et la vignette
// tirée partait hors de l'écran. Sous `sm`, la feuille n'en a pas.
const VIEW_CLASS: Record<WorksView, string> = {
  sheet: "sm:max-w-[min(960px,calc(100%-3rem))]",
  manage:
    "sm:inset-0 sm:m-auto sm:max-w-[min(820px,calc(100%-3rem))] sm:translate-x-0 sm:translate-y-0",
}

// Les réglages de la fenêtre des réalisations, pour `useModalController().open()`. **Hauteur fixe**, la même pour les
// deux vues, avec ou sans image. Sans marge intérieure (l'affiche
// va jusqu'aux bords), en bas de l'écran sur mobile. Un clic à côté ne la ferme pas. Passer d'une vue à l'autre,
// c'est rouvrir la même fenêtre : React garde le composant, seuls la vue et la largeur changent.
export function decoratorWorksWindow(
  decorator: Decorator,
  { canUpdate, view = "sheet" }: { canUpdate: boolean; view?: WorksView }
) {
  return {
    components: (
      <DecoratorWorksModal
        decorator={decorator}
        canUpdate={canUpdate}
        view={view}
      />
    ),
    disablePointerDismissal: true,
    contentClassName: cn(
      MOBILE_SHEET_CLASS,
      "flex h-[min(760px,calc(100dvh-3rem))] max-h-[calc(100dvh-3rem)] flex-col gap-0 overflow-hidden rounded-[18px] bg-card p-0 text-foreground max-sm:overflow-hidden max-sm:p-0",
      VIEW_CLASS[view]
    ),
  }
}

// La fenêtre des réalisations d'un décorateur (`maquette/decisions/bo-decorateurs.md`) : la fiche « affiche de
// film », et « Gérer les images » pour qui a le droit de les modifier. `decorator` est la ligne de la liste, telle
// qu'à l'ouverture ; les images se lisent ici.
function DecoratorWorksModal({
  decorator,
  canUpdate,
  view,
}: {
  decorator: Decorator
  canUpdate: boolean
  view: WorksView
}) {
  const { open } = useModalController()
  const show = (next: WorksView) =>
    open(decoratorWorksWindow(decorator, { canUpdate, view: next }))

  if (view === "manage") {
    return (
      <DecoratorWorksManage
        decorator={decorator}
        onBack={() => show("sheet")}
      />
    )
  }
  return (
    <DecoratorWorksSheet
      decorator={decorator}
      onManage={canUpdate ? () => show("manage") : undefined}
    />
  )
}

// La fiche : elle suit le thème.
function DecoratorWorksSheet({
  decorator,
  onManage,
}: {
  decorator: Decorator
  onManage?: () => void
}) {
  const { close } = useModalController()
  const { data, error, refetch } = useFetchDecoratorWorks(decorator.id)

  return (
    <>
      {/* Posée sur l'image : un îlot encre (`dark`), lisible sur toute image. */}
      <button
        type="button"
        onClick={close}
        // Au retour de « Gérer les images », le focus reste dans la fenêtre.
        autoFocus
        aria-label={MODAL.button.close}
        className="dark absolute top-3.5 right-3.5 z-10 grid size-[34px] cursor-pointer place-items-center rounded-full border border-foreground/22 bg-background/55 text-foreground backdrop-blur-sm outline-none focus-visible:shadow-lux-focus"
      >
        <XIcon aria-hidden="true" className="size-4" />
      </button>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <DecoratorWorksHero
          decorator={decorator}
          cover={data ? (data[0]?.url ?? null) : undefined}
        />
        <div className="flex items-center justify-between gap-3 px-[18px] pt-[18px] pb-3 md:px-8 md:pt-[22px] md:pb-3.5">
          <h3 className="text-xs font-bold tracking-[0.16em] uppercase">
            {DECORATOR.works.title}
            <span className="ml-1.5 tracking-normal text-meta">
              {data ? data.length : decorator.worksCount}
            </span>
          </h3>
          {/* Sans image, le bouton est dans l'état vide de la mosaïque. */}
          {onManage && data && data.length > 0 ? (
            <Button type="button" onClick={onManage}>
              <ImagePlusIcon aria-hidden="true" />
              {DECORATOR.works.manage.open}
            </Button>
          ) : null}
        </div>
        <DecoratorWorksMosaic
          works={data}
          expectedCount={decorator.worksCount}
          error={error}
          onRetry={() => refetch()}
          onAdd={onManage}
        />
      </div>
    </>
  )
}
