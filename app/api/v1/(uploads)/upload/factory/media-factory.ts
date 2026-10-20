// Ce que `MediasServicesImpl.create` attend pour un fichier reçu : le nom, la taille et le type viennent du

import { CreateMediaDto } from "@/features/medias/dto/schema"
import { SaveMediaDto } from "../schema"

// fichier ; la clé et l'extension, de ce que `generateS3Key` en a tiré (jamais du nom envoyé).
export const createMediaFactory = ({
  key,
  file,
  extension,
}: SaveMediaDto): CreateMediaDto => ({
  key,
  originalName: file.name,
  mimetype: file.type,
  size: file.size,
  extension,
})
