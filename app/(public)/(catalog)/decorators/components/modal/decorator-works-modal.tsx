"use client"

import { DecoratorWorksSheet } from "@/components/shared/DecoratorWorks/decorator-works-sheet"
import {
  WORKS_SHEET_WIDTH_CLASS,
  WORKS_WINDOW_CLASS,
} from "@/components/shared/DecoratorWorks/decorator-works-window"
import { CATALOG } from "@/constants/catalog"
import type { PublicDecorator } from "@/features/decorators/dto/schema"
import { cn } from "@/lib/utils"

import { useFetchCatalogDecorator } from "../../hooks/use-fetch-catalog-decorator"

// Les réglages de la fenêtre des réalisations du catalogue, pour `useModalController().open()` : la même fiche « affiche
// de film » que le back-office. Un clic à côté ne la ferme pas. `onBack` ramène à la fiche du décorateur.
export function catalogWorksWindow(
  decorator: PublicDecorator,
  onBack: () => void
) {
  return {
    components: <CatalogWorksModal decorator={decorator} onBack={onBack} />,
    disablePointerDismissal: true,
    contentClassName: cn(WORKS_WINDOW_CLASS, WORKS_SHEET_WIDTH_CLASS),
  }
}

// Les réalisations d'un décorateur, **en lecture seule** (demandé le 20/12/2026) : ni ajout ni « Gérer les images ».
// Elles viennent de la fiche publique, déjà lue par la fenêtre d'où l'on vient.
function CatalogWorksModal({
  decorator,
  onBack,
}: {
  decorator: PublicDecorator
  onBack: () => void
}) {
  const { data, error, refetch } = useFetchCatalogDecorator(decorator.id)

  return (
    <DecoratorWorksSheet
      profile={data ?? decorator}
      works={data?.works}
      expectedCount={data?.works.length ?? 0}
      error={error}
      onRetry={() => refetch()}
      back={{
        label: CATALOG.decoratorsPage.detail.backToProfile,
        onBack,
      }}
    />
  )
}
