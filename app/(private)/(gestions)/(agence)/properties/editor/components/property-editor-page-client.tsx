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
import { DeletePropertyModal } from "../../components/modal/delete-property-modal"
import { useFetchProperty } from "../../hooks/use-fetch-property"
import {
  PropertyEditorSkeleton,
  PropertyNotFound,
} from "./property-editor-states"

// La colonne du formulaire : étroite, centrée, comme un formulaire de page.
function EditorColumn({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-3xl">{children}</div>
}

// L'éditeur de bien. Sans `id` (`/properties/editor`) il ajoute un bien ; avec (`/properties/
// editor/[id]`) il modifie celui-là. Les deux montrent le même `PropertyForm`, et reviennent à la
// liste une fois le bien enregistré ou l'on annule.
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

function CreateProperty() {
  const router = useRouter()
  const goToList = () => router.push(APP_PAGES.properties.path)

  // Le titre est celui de l'éditeur, pas de la route : « Biens » devient le niveau parent.
  usePageHeader({
    title: PROPERTY.editor.createTitle,
    subtitle: PROPERTY.editor.createSubtitle,
    parentHref: APP_PAGES.properties.path,
  })

  return (
    <EditorColumn>
      <PropertyForm onSuccess={goToList} onCancel={goToList} />
    </EditorColumn>
  )
}

// « Supprimer » ouvre sa fenêtre par le `ModalProvider` ; supprimer ramène à la liste. Le nom du
// bien devient le titre de la topbar (`usePageHeader`) une fois chargé.
function EditProperty({ id, canDelete }: { id: string; canDelete: boolean }) {
  const router = useRouter()
  const modal = useModalController()
  const {
    data: property,
    isPending,
    isError,
    error,
    refetch,
  } = useFetchProperty(id)
  // Le bien vient d'être supprimé : la page attend le changement de route sans recharger une
  // fiche qui n'existe plus (ce serait un « introuvable » qui clignote).
  const [isRemoved, setRemoved] = useState(false)
  const goToList = () => router.push(APP_PAGES.properties.path)

  usePageHeader(
    property
      ? {
          title: property.name,
          subtitle: PROPERTY.editor.editTitle,
          parentHref: APP_PAGES.properties.path,
        }
      : null
  )

  if (isPending || isRemoved) {
    return (
      <EditorColumn>
        <PropertyEditorSkeleton />
      </EditorColumn>
    )
  }
  if (isError) {
    return (
      <EditorColumn>
        {error instanceof NotFound ? (
          <PropertyNotFound />
        ) : (
          <ListError onRetry={() => refetch()} />
        )}
      </EditorColumn>
    )
  }

  // `alertdialog` : une confirmation qui interrompt l'utilisateur.
  const openDelete = () =>
    modal.open({
      components: (
        <DeletePropertyModal
          property={property}
          onDeleted={() => {
            setRemoved(true)
            goToList()
          }}
        />
      ),
      size: "md",
      role: "alertdialog",
    })

  return (
    <EditorColumn>
      <div className="flex flex-col gap-6">
        {canDelete ? (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="destructive"
              onClick={openDelete}
              className="h-9 gap-2 rounded-md px-4"
            >
              <Trash2Icon />
              {PROPERTY.button.delete}
            </Button>
          </div>
        ) : null}
        <PropertyForm
          property={property}
          onSuccess={goToList}
          onCancel={goToList}
        />
      </div>
    </EditorColumn>
  )
}
