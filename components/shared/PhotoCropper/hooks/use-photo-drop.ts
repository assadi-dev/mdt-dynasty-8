"use client"

import Uppy, { type Meta, type UppyFile } from "@uppy/core"
import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useState,
} from "react"

// Les fichiers d'Uppy, sans métadonnées ni réponse de serveur : il n'y a pas d'envoi.
type DroppedFile = UppyFile<Meta, Record<string, never>>

// L'entrée d'**une** photo, par Uppy, comme celle des photos d'un bien (`usePhotoIntake`) : Uppy est la porte
// d'entrée du dépôt, du sélecteur de fichiers et du presse-papiers (`useDropzone` de `PhotoDropzone`), et rien
// de plus. Dès qu'il a reçu un lot, ses fichiers en sont retirés et le **premier** part à `onFile` ; les
// autres sont ignorés. Ses restrictions ne servent qu'à une chose : les types acceptés (`accept`) deviennent le
// filtre du sélecteur de fichiers du système. C'est `select` de `usePhotoCropper`, qui reçoit `onFile`, qui juge
// le format et la taille et dit pourquoi (une seule source des messages) : un fichier qu'Uppy refuse lui est
// donc passé aussi. Il ne garde rien : la zone peut disparaître (une photo est choisie) sans rien perdre.
export function usePhotoDrop({
  accept,
  onFile,
}: {
  accept: readonly string[]
  onFile: (file: File) => void
}) {
  const uid = useId()
  // Une seule instance pour toute la vie de la zone. Sans plugin d'interface, Uppy n'ouvre rien : il n'y a rien
  // à fermer.
  const [uppy] = useState(
    () =>
      new Uppy({
        id: `photo-${uid}`,
        autoProceed: false,
        restrictions: { allowedFileTypes: [...accept] },
      })
  )

  const acceptKey = accept.join(",")
  useEffect(() => {
    uppy.setOptions({
      restrictions: { allowedFileTypes: acceptKey.split(",") },
    })
  }, [uppy, acceptKey])

  // Ce que l'écouteur voit toujours à jour, sans se réabonner à chaque rendu.
  const emitFile = useEffectEvent(onFile)

  // Branché **avec** l'affichage de la zone (`useLayoutEffect`) : sous `useEffect`, un fichier arrivé entre les deux
  // entrait dans Uppy sans que personne ne l'écoute, et se perdait sans un mot.
  useLayoutEffect(() => {
    function onFilesAdded(files: DroppedFile[]) {
      uppy.removeFiles(files.map((file) => file.id))
      const first = files.find((file) => file.data instanceof File)
      if (first) emitFile(first.data as File)
    }
    // Un fichier d'un type refusé n'entre pas dans Uppy : `select` le juge et écrit le refus.
    function onRestrictionFailed(file: DroppedFile | undefined) {
      if (file?.data instanceof File) emitFile(file.data)
    }
    uppy.on("files-added", onFilesAdded)
    uppy.on("restriction-failed", onRestrictionFailed)
    return () => {
      uppy.off("files-added", onFilesAdded)
      uppy.off("restriction-failed", onRestrictionFailed)
    }
  }, [uppy])

  // Des fichiers qui ne passent pas par la zone de dépôt (le presse-papiers).
  function addFiles(files: File[], source: string) {
    uppy.addFiles(
      files.map((file) => ({
        name: file.name,
        type: file.type,
        data: file,
        source,
      }))
    )
  }

  return { uppy, addFiles }
}
