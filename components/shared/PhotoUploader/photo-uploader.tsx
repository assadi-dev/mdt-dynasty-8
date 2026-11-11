"use client"

import { UppyContextProvider } from "@uppy/react"
import { ImageOffIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useId } from "react"

import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { EASE_OUT } from "@/lib/animation"
import { cn } from "@/lib/utils"

import { usePhotoIntake } from "./hooks/use-photo-intake"
import { usePhotoList } from "./hooks/use-photo-list"
import { usePhotoPageSize } from "./hooks/use-photo-page-size"
import { PhotoDropzone } from "./photo-dropzone"
import { PhotoGrid } from "./photo-grid"
import type {
  PhotoItem,
  PhotoPageSize,
  PhotoRules,
  PhotoUploaderClassNames,
  PhotoUploaderLabels,
} from "./types"

// Les refus qu'on liste ; au-delà, un « … et N autres ».
const REJECTIONS_SHOWN = 3

export type PhotoUploaderProps = PhotoRules & {
  // La liste des photos, dans l'ordre : la première est la couverture. Le composant ne la garde pas, il
  // la reçoit et rend la suivante (`onChange`) : un champ de formulaire s'y branche tel quel.
  value: PhotoItem[]
  onChange: (photos: PhotoItem[]) => void
  labels: PhotoUploaderLabels
  classNames?: PhotoUploaderClassNames
  // Photos par page de la galerie ; au-delà, une page de plus (les boutons « précédent » et « suivant »
  // sont toujours là, grisés tant qu'il n'y a pas d'autre page). Un nombre
  // fixe, ou un nombre par taille d'écran : par défaut 4 sous `sm` (deux colonnes, deux rangées) et 6
  // au-delà (trois colonnes, deux rangées).
  pageSize?: PhotoPageSize
  // Le nombre de **rangées** par page, à la place d'un nombre de photos : la galerie mesure sa grille et montre autant de
  // photos que de colonnes tracées × `pageRows` (une colonne de plus tient dans la largeur ? elle est ajoutée). `pageSize`
  // ne sert alors que de départ, avant la mesure. À associer à une grille dont les colonnes viennent de la largeur
  // (`repeat(auto-fill, …)`, `BO_PHOTOS.grid`) ; avec la grille par défaut, les colonnes ne changent qu'au seuil `sm`.
  pageRows?: number
  disabled?: boolean
  // Le message d'erreur du champ (« Ajoutez au moins une photo. ») : il s'affiche sous la zone, dans un
  // composant « Empty » avec son icône, et la zone passe en erreur. Absent, aucune erreur.
  error?: string
}

// Dépôt et classement des photos d'un bien : une zone où l'on dépose, clique ou colle ses fichiers
// (Uppy, qui refuse ce qui n'est pas du bon type ni du bon poids), puis une galerie où l'on glisse les
// photos pour les réordonner (Swapy), d'où on les retire, et que des boutons feuillettent par pages. Les
// photos entrent et sortent par une animation (Motion). La première photo est la couverture.
//
// Chaque responsabilité a son hook : `usePhotoIntake` (Uppy), `useSwapySort` (Swapy), `usePhotoList`
// (la liste). Le composant les assemble et n'écrit aucun texte (`labels`) ni aucun habillage propre
// (`classNames`, jetons shadcn par défaut) : le back-office y met le sien (`BO_PHOTOS`).
//
//   <PhotoUploader value={photos} onChange={setPhotos} maxFiles={30} maxFileSize={512_000}
//     accept={["image/jpeg", "image/png"]} labels={labels} />
export function PhotoUploader({
  value,
  onChange,
  accept,
  maxFileSize,
  maxFiles,
  labels,
  classNames,
  pageSize,
  pageRows,
  disabled = false,
  error,
}: PhotoUploaderProps) {
  const errorId = useId()
  const photosPerPage = usePhotoPageSize(pageSize)
  const list = usePhotoList({ value, onChange })
  const intake = usePhotoIntake({
    accept,
    maxFileSize,
    maxFiles,
    knownIds: value.map((photo) => photo.id),
    onAccept: list.add,
  })

  const shown = intake.rejections.slice(0, REJECTIONS_SHOWN)
  const hidden = intake.rejections.length - shown.length

  return (
    <div className={cn("flex flex-col gap-[18px]", classNames?.root)}>
      <div className="flex flex-col gap-2">
        <UppyContextProvider uppy={intake.uppy}>
          <PhotoDropzone
            labels={labels}
            classNames={classNames}
            isFull={value.length >= maxFiles}
            invalid={error !== undefined}
            disabled={disabled}
            describedBy={error !== undefined ? errorId : undefined}
            onBatchStart={intake.beginBatch}
            onPaste={(files) => intake.addFiles(files, "paste")}
          />
        </UppyContextProvider>

        {/* Il se déplie et se replie comme l'erreur d'un champ (`FieldError`) : `marginTop` négatif =
            l'écart de 8 px du conteneur, sinon il apparaîtrait d'un coup avant la hauteur. */}
        <AnimatePresence initial={false}>
          {error !== undefined ? (
            <motion.div
              key="error"
              initial={{ opacity: 0, height: 0, marginTop: -8 }}
              animate={{ opacity: 1, height: "auto", marginTop: 0 }}
              exit={{ opacity: 0, height: 0, marginTop: -8 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="overflow-hidden"
            >
              <Empty
                id={errorId}
                role="alert"
                className={cn(
                  "gap-0 border border-destructive/40 bg-destructive/5 p-4",
                  classNames?.error
                )}
              >
                <EmptyHeader>
                  <EmptyMedia
                    variant="icon"
                    className={cn(
                      "mb-1 bg-destructive/10 text-destructive",
                      classNames?.errorMedia
                    )}
                  >
                    <ImageOffIcon aria-hidden="true" />
                  </EmptyMedia>
                  <EmptyTitle
                    className={cn("text-destructive", classNames?.errorText)}
                  >
                    {error}
                  </EmptyTitle>
                </EmptyHeader>
              </Empty>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {shown.length > 0 ? (
          <ul
            role="alert"
            className={cn(
              "flex flex-col gap-0.5 text-xs text-destructive",
              classNames?.rejections
            )}
          >
            {shown.map((rejection, index) => (
              <li key={`${rejection.fileName}-${index}`}>
                {labels.rejected[rejection.reason](rejection.fileName)}
              </li>
            ))}
            {hidden > 0 ? <li>{labels.rejectedMore(hidden)}</li> : null}
          </ul>
        ) : null}
      </div>

      {value.length > 0 ? (
        <PhotoGrid
          photos={value}
          pageSize={photosPerPage}
          pageRows={pageRows}
          labels={labels}
          classNames={classNames}
          disabled={disabled}
          onReorder={list.reorder}
          onRemove={list.remove}
          onMove={list.move}
        />
      ) : null}
    </div>
  )
}
