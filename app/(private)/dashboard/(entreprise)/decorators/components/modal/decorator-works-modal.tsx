"use client"

import { DecoratorWorksSheet } from "@/components/shared/DecoratorWorks/decorator-works-sheet"
import {
  WORKS_SHEET_WIDTH_CLASS,
  WORKS_WINDOW_CLASS,
} from "@/components/shared/DecoratorWorks/decorator-works-window"
import type { Decorator } from "@/features/decorators/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { useFetchDecoratorWorks } from "../../hooks/use-fetch-decorator-works"
import { DecoratorWorksManage } from "./decorator-works-manage"

type WorksView = "sheet" | "manage"

// La largeur et le placement de chaque vue ; le reste est commun (`WORKS_WINDOW_CLASS`). « Gérer les images » est plus
// étroite que la fiche (820 px), et centrée **sans translation** : le glisser-déposer des vignettes (Swapy) compte celle
// de la fenêtre à chaque échange, et la vignette tirée partait hors de l'écran. Sous `sm`, la feuille n'en a pas.
const VIEW_CLASS: Record<WorksView, string> = {
  sheet: WORKS_SHEET_WIDTH_CLASS,
  manage:
    "sm:inset-0 sm:m-auto sm:max-w-[min(820px,calc(100%-3rem))] sm:translate-x-0 sm:translate-y-0",
}

// Les réglages de la fenêtre des réalisations, pour `useModalController().open()`. Un clic à côté ne la ferme pas.
// Passer d'une vue à l'autre, c'est rouvrir la même fenêtre : React garde le composant, seuls la vue et la largeur
// changent.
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
    contentClassName: cn(WORKS_WINDOW_CLASS, VIEW_CLASS[view]),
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
    <BackOfficeWorksSheet
      decorator={decorator}
      onManage={canUpdate ? () => show("manage") : undefined}
    />
  )
}

function BackOfficeWorksSheet({
  decorator,
  onManage,
}: {
  decorator: Decorator
  onManage?: () => void
}) {
  const { data, error, refetch } = useFetchDecoratorWorks(decorator.id)

  return (
    <DecoratorWorksSheet
      profile={decorator}
      works={data}
      expectedCount={decorator.worksCount}
      error={error}
      onRetry={() => refetch()}
      onManage={onManage}
    />
  )
}
