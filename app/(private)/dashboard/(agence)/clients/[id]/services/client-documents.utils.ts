import { CLIENT_DOCUMENT } from "@/constants/client-document"
import type { ClientDocument } from "@/features/client-documents/dto/schema"

// « 245 Ko », « 1 240 Ko » : la taille en Ko, comme la maquette. Un fichier de moins de 1 Ko compte pour 1.
export const toDocumentSize = (bytes: number) =>
  `${Math.max(1, Math.round(bytes / 1024)).toLocaleString("fr-FR")} ${CLIENT_DOCUMENT.unit}`

// L'adresse du fichier : la route des médias (`GET /api/v1/media?key=`), qui exige une session. La clé de
// stockage porte des « / » : elle s'encode.
export const toDocumentFileUrl = (key: string) =>
  `/api/v1/media?key=${encodeURIComponent(key)}`

export const isImageDocument = ({
  mimetype,
}: Pick<ClientDocument, "mimetype">) => mimetype.startsWith("image/")

export const isPdfDocument = ({ mimetype }: Pick<ClientDocument, "mimetype">) =>
  mimetype === "application/pdf"

// « PDF », « PNG » : la pastille de format de la carte.
export const toDocumentFormat = ({
  extension,
}: Pick<ClientDocument, "extension">) => extension.toUpperCase()

// Ce qui identifie un fichier choisi : le même fichier déposé deux fois (même nom, type, taille et date de
// modification) n'entre pas deux fois dans la liste.
export const toFileKey = (file: File) =>
  [file.name, file.type, file.size, file.lastModified].join("|")
