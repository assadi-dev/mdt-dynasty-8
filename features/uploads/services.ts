import type { z } from "zod"

import { AccountsServicesImpl } from "@/features/accounts/services"
import { ValidationError } from "@/lib/errors"

import {
  UPLOAD_MIME_TYPES,
  UPLOAD_NAME_MAX_LENGTH,
  type UploadMimeType,
} from "./dto/schema"
import { uploadsValidator } from "./dto/validator"
import type { UploadsServices } from "./entities/services"
import { UploadsWriteRepositoriesImpl as write } from "./repositories/write"

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// Le nom d'origine tel qu'on le rend : sans dossier (un navigateur ancien envoie « C:\fakepath\photo.jpg »),
// sans espace au bord, borné. Il ne sert qu'à l'affichage et à la ligne `medias` à venir : le disque ne
// le voit jamais.
function originalNameFactory(name: string) {
  const base = name.split(/[\\/]/).pop()?.trim() ?? ""
  return base.slice(0, UPLOAD_NAME_MAX_LENGTH)
}

export const UploadsServicesImpl: UploadsServices = {
  async receive(dto) {
    await AccountsServicesImpl.requireUser()
    const { file, prefix } = unwrap(uploadsValidator.validateReceive(dto))

    // Le validator a vérifié que le type est de la liste : l'extension s'en déduit.
    const extension = UPLOAD_MIME_TYPES[file.type as UploadMimeType]
    const bytes = new Uint8Array(await file.arrayBuffer())

    const { key: fileName, savedPath } = await write.save({
      timestamp: Date.now(),
      extension,
      bytes,
    })

    return {
      key: `${prefix}/${fileName}`,
      originalName: originalNameFactory(file.name),
      size: bytes.byteLength,
      mimetype: file.type,
      extension,
      savedPath,
    }
  },
}
