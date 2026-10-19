import { mkdir, rm, writeFile } from "node:fs/promises"
import path from "node:path"

import { ENV } from "@/core/env"

import type { IUploadsWriteRepository } from "../entities/repository"

// Combien de millisecondes suivantes on essaie avant d'abandonner (des envois parallèles les prennent
// une à une : en pratique, quelques-unes au plus).
const MAX_ATTEMPTS = 1000

// Le dossier d'attente : relatif à la racine du projet, ou absolu.
function chunkRoot() {
  return path.join(process.cwd(), ENV.UPLOAD_CHUNK_DIR)
}

function isAlreadyThere(error: unknown) {
  return (error as NodeJS.ErrnoException | null)?.code === "EEXIST"
}

export const UploadsWriteRepositoriesImpl: IUploadsWriteRepository = {
  async save({ timestamp, extension, bytes }) {
    const root = chunkRoot()
    await mkdir(root, { recursive: true })

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const stamp = timestamp + attempt
      const directory = path.join(root, String(stamp))
      // `mkdir` sans `recursive` réserve le dossier d'un coup : s'il existe déjà (deux envois dans la même
      // milliseconde), il échoue en EEXIST et on prend la milliseconde suivante. Un test d'existence
      // suivi d'une création laisserait passer deux envois simultanés sur le même dossier.
      try {
        await mkdir(directory)
      } catch (error) {
        if (isAlreadyThere(error)) continue
        throw error
      }

      const key = `${stamp}.${extension}`
      const savedPath = path.join(stamp.toString(), key)

      try {
        await writeFile(path.join(root, savedPath), bytes, { flag: "wx" })
      } catch (error) {
        // Pas de dossier vide laissé derrière un envoi qui a échoué.
        await rm(directory, { recursive: true, force: true })
        throw error
      }
      return { key, savedPath }
    }

    throw new Error(
      `Aucun dossier libre après ${MAX_ATTEMPTS} essais (${timestamp}).`
    )
  },
}
