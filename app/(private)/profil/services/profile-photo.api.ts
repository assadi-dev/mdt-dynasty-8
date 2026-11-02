import { readHttpError } from "@/core/http/http-errors"
import { S3_STORAGE_PREFIXES } from "@/core/storage"
import {
  EmployeeSchema,
  type UpdatePhotoDto,
} from "@/features/employees/dto/schema"
import { uploadPictureApi } from "@/lib/upload-picture"

// La photo d'un employé a sa propre route, au singulier (`app/api/v1/(employees)/employee/[id]/photo`).
const ITEM_URL = "/api/v1/employee"
const JSON_HEADERS = { "Content-Type": "application/json" }

// Envoie la photo (déjà recadrée en 1:1) dans `photos/employees/` et rend l'id du média créé, celui que
// `updateProfilePhotoApi` attend. Lève si l'envoi est refusé (format, taille).
export const uploadProfilePhotoApi = (file: File) =>
  uploadPictureApi(file, S3_STORAGE_PREFIXES.employeesPictures)

// Pose une photo déjà envoyée (`photoId`) ou retire la photo actuelle (`null`). L'API ne l'accepte que de
// l'employé lui-même ou du rôle système (403 sinon) ; l'ancienne photo est supprimée du stockage.
export const updateProfilePhotoApi = async (
  employeeId: string,
  input: UpdatePhotoDto
) => {
  const response = await fetch(
    `${ITEM_URL}/${encodeURIComponent(employeeId)}/photo`,
    { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify(input) }
  )
  if (!response.ok) throw await readHttpError(response)
  return EmployeeSchema.parse(await response.json())
}
