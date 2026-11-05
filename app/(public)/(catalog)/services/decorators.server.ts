import { DecoratorsServicesImpl } from "@/features/decorators/services"

import { fetchLatestDecoratorsApi, USE_SIGNATURES_MOCK } from "./decorators.api"

// La lecture des derniers décorateurs **côté serveur**, pour le préchargement de `DecoratorsSection` : une URL relative
// (`/api/v1/decorators/latest`) ne se résout pas ici, on appelle donc le service directement, la vraie lecture en base.
// Ce fichier n'est importé que par la section (un composant serveur) : il ne doit jamais l'être par un hook ou un composant
// client, le service tire l'accès à la base dans le navigateur. Avec le mock, rien n'est lu en base : la voie du fichier.
export function loadLatestDecorators() {
  if (USE_SIGNATURES_MOCK) return fetchLatestDecoratorsApi()
  return DecoratorsServicesImpl.latest()
}
