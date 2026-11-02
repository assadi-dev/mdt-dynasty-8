"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"

import { EMPLOYEES } from "@/app/(private)/dashboard/(entreprise)/employees/services/employees.queries"
import { TEAM_MEMBERS } from "@/app/(private)/dashboard/(entreprise)/trombinoscope/services/team-members.queries"
import { EMPLOYEE } from "@/constants/employee"
import { userFacingMessage } from "@/lib/http-error-message"
import { toast } from "@/lib/toaster"

import {
  updateProfilePhotoApi,
  uploadProfilePhotoApi,
} from "../services/profile-photo.api"

// Pose la photo de l'employé connecté (`File`, déjà recadrée en 1:1) ou la retire (`null`) : le fichier part
// d'abord vers `photos/employees/`, puis le média créé est rattaché à la fiche
// (`PATCH /employee/[id]/photo`). Sans photo, rien n'est envoyé au stockage.
async function savePhoto(employeeId: string, photo: File | null) {
  const photoId = photo ? (await uploadProfilePhotoApi(photo)).id : null
  return updateProfilePhotoApi(employeeId, { photoId })
}

// L'écriture de la photo de « Mon profil ». À la réussite : les listes et la fiche de l'employé (page
// Employés) et le trombinoscope se rechargent, la page serveur se relit (la carte reçoit l'adresse signée de
// la nouvelle photo), puis un toast. Le toast d'échec porte le refus de l'API (4xx), jamais de détail technique.
export function useProfilePhotoMutation() {
  const queryClient = useQueryClient()
  const router = useRouter()

  const updatePhoto = useMutation({
    mutationFn: ({
      employeeId,
      photo,
    }: {
      employeeId: string
      photo: File | null
    }) => savePhoto(employeeId, photo),
    onSuccess: (_employee, { employeeId, photo }) => {
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.collection })
      queryClient.invalidateQueries({ queryKey: EMPLOYEES.detail(employeeId) })
      queryClient.invalidateQueries({ queryKey: TEAM_MEMBERS.collection })
      router.refresh()
      toast.success({
        title: photo
          ? EMPLOYEE.success.updatePhoto
          : EMPLOYEE.success.removePhoto,
      })
    },
    onError: (error: Error, { photo }) =>
      toast.error({
        title: photo ? EMPLOYEE.error.updatePhoto : EMPLOYEE.error.removePhoto,
        description: userFacingMessage(error),
      }),
  })

  return { updatePhoto }
}
