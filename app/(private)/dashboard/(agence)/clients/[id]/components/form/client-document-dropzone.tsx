"use client"

import { UppyContextProvider } from "@uppy/react"
import { FileUpIcon } from "lucide-react"

import { BO_PHOTO_DROPZONE } from "@/components/shared/Inputs/bo-field"
import { PhotoDropzone } from "@/components/shared/PhotoUploader/photo-dropzone"
import type { PhotoDropzoneLabels } from "@/components/shared/PhotoUploader/types"
import { CLIENT_DOCUMENT } from "@/constants/client-document"
import {
  CLIENT_DOCUMENT_MAX_FILES,
  CLIENT_DOCUMENT_MAX_SIZE,
} from "@/features/client-documents/dto/schema"

import type { useClientDocumentIntake } from "../../hooks/use-client-document-intake"

const MAX_SIZE_MB = CLIENT_DOCUMENT_MAX_SIZE / (1024 * 1024)
const { dropzone } = CLIENT_DOCUMENT.form

const LABELS: PhotoDropzoneLabels = {
  dropTitle: dropzone.title,
  dropPaste: dropzone.paste,
  dropFull: dropzone.full,
  dropFormats: `${dropzone.formats} · ${MAX_SIZE_MB} Mo ${dropzone.maxSize} · ${CLIENT_DOCUMENT_MAX_FILES} ${dropzone.maxFiles}`,
}

type Intake = ReturnType<typeof useClientDocumentIntake>

// La zone de dépôt des fichiers d'un document : celle des photos (`PhotoDropzone`, contour pointillé or), sans
// recadrage et **multiple** (10 fichiers au plus). Un clic ouvre le sélecteur de fichiers, on y glisse des
// fichiers, on y colle (Ctrl / ⌘ + V quand elle a le focus). Uppy, qui contrôle le type et le poids, est la porte
// d'entrée (`useClientDocumentIntake`, tenu par le formulaire : il connaît la liste). Pleine (`isFull`), un clic
// n'ouvre plus rien et la zone le dit. `invalid` colore le contour (la raison s'écrit sous la zone).
export function ClientDocumentDropzone({
  intake,
  isFull,
  disabled = false,
  invalid = false,
  describedBy,
}: {
  intake: Pick<Intake, "uppy" | "beginBatch" | "addFiles">
  isFull: boolean
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
}) {
  return (
    <UppyContextProvider uppy={intake.uppy}>
      <PhotoDropzone
        labels={LABELS}
        classNames={BO_PHOTO_DROPZONE}
        icon={FileUpIcon}
        isFull={isFull}
        invalid={invalid}
        disabled={disabled}
        describedBy={describedBy}
        onBatchStart={intake.beginBatch}
        onPaste={(files) => {
          // Une zone pleine ou en lecture seule ne prend rien, même collé dessus.
          if (disabled || isFull) return
          intake.addFiles(files, "paste")
        }}
      />
    </UppyContextProvider>
  )
}
