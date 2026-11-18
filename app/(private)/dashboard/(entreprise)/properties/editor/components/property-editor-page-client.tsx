"use client"

import { Trash2Icon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { usePageHeader } from "@/components/shared/DashboardLayout/hooks/use-page-header"
import { ListError } from "@/components/shared/ListStates/list-states"
import { Button } from "@/components/ui/button"
import { PROPERTY } from "@/constants/property"
import { NotFound } from "@/core/http/http-errors"
import { APP_PAGES } from "@/core/page-and-routes"
import { useModalController } from "@/hooks/use-modal-controller"

import { PropertyForm } from "../../components/form/property-form"
import { DeletePropertiesModal } from "../../components/modal/delete-properties-modal"
import { useFetchProperty } from "../../hooks/use-fetch-property"
import { toStepSubtitle } from "../../services/properties.utils"
import {
  PropertyEditorSkeleton,
  PropertyNotFound,
} from "./property-editor-states"

// L'éditeur de bien. Sans `id` (`/properties/editor`) il ajoute un bien ; avec (`/properties/
// editor/[id]`) il modifie celui-là. Les deux montrent le même `PropertyForm` en quatre étapes, et
// reviennent à la liste une fois le bien enregistré.
export function PropertyEditorPageClient({
  id,
  canDelete = false,
}: {
  id?: string
  // Seulement pour la modification : « Supprimer » est masqué s'il est refusé.
  canDelete?: boolean
}) {
  return id === undefined ? (
    <CreateProperty />
  ) : (
    <EditProperty id={id} canDelete={canDelete} />
  )
}

// Le titre de la topbar est celui de l'éditeur, son sous-titre l'étape courante (« Étape 2 sur 4 —
// Adresse et localisation ») : le formulaire dit à chaque changement d'étape où il en est.
// « Biens » devient le niveau parent du fil d'Ariane.
function useEditorHeader(title: string) {
  const [step, setStep] = useState(0)
  usePageHeader({
    title,
    subtitle: toStepSubtitle(step),
    parentHref: APP_PAGES.manageProperties.path,
  })
  return setStep
}

function CreateProperty() {
  const router = useRouter()
  const setStep = useEditorHeader(PROPERTY.editor.createTitle)

  return (
    <PropertyForm
      onSuccess={() => router.push(APP_PAGES.manageProperties.path)}
      onStepChange={setStep}
    />
  )
}

// « Supprimer » ouvre sa fenêtre par le `ModalProvider` ; supprimer ramène à la liste. « Enregistrer » est celui du
// formulaire, dans la même rangée. La maquette ne dessine pas la modification : elle reprend les quatre étapes de l'ajout.
function EditProperty({ id, canDelete }: { id: string; canDelete: boolean }) {
  const router = useRouter()
  const modal = useModalController()
  const setStep = useEditorHeader(PROPERTY.editor.editTitle)
  const {
    data: property,
    isPending,
    isError,
    error,
    refetch,
  } = useFetchProperty(id)
  // Le bien vient d'être supprimé : la page attend le changement de route sans recharger un
  // bien qui n'existe plus (ce serait un « introuvable » qui clignote).
  const [isRemoved, setRemoved] = useState(false)
  const goToList = () => router.push(APP_PAGES.manageProperties.path)

  if (isPending || isRemoved) return <PropertyEditorSkeleton />
  if (isError) {
    return error instanceof NotFound ? (
      <PropertyNotFound />
    ) : (
      <ListError onRetry={() => refetch()} />
    )
  }

  // `alertdialog` : une confirmation qui interrompt l'utilisateur.
  const openDelete = () =>
    modal.open({
      components: (
        <DeletePropertiesModal
          properties={[property]}
          onDeleted={() => {
            setRemoved(true)
            goToList()
          }}
        />
      ),
      size: "md",
      role: "alertdialog",
    })

  // « Supprimer » est dans la rangée du formulaire, à gauche de « Enregistrer » (`PropertyForm`).
  return (
    <PropertyForm
      key={property.id}
      property={property}
      toolbar={
        canDelete ? (
          <Button
            type="button"
            variant="destructive"
            onClick={openDelete}
            className="h-9 gap-2 rounded-[10px] px-4"
          >
            <Trash2Icon />
            {PROPERTY.button.delete}
          </Button>
        ) : null
      }
      onSuccess={goToList}
      onStepChange={setStep}
    />
  )
}
