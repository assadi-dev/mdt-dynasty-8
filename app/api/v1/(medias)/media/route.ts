import type { NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { MediaFile } from "@/features/medias/dto/schema"
import { MediasServicesImpl } from "@/features/medias/services"

// Le nom du fichier dans `Content-Disposition` (RFC 5987) : encodé, avec les caractères que
// `encodeURIComponent` laisse passer (`'()*`) et qui y ont un sens.
const encodeFileName = (name: string) =>
  encodeURIComponent(name).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  )

// Les en-têtes d'un fichier servi (entier ou par morceaux). Le type vient de la ligne `medias`, pas de la
// requête. `nosniff` et `sandbox` : un fichier envoyé par un utilisateur ne s'exécute jamais, même si son type
// stocké était trompeur.
function fileHeaders({ media, file }: MediaFile) {
  const headers = new Headers({
    "Content-Type": media.mimetype,
    // Les octets de ce flux : la plage demandée, ou tout le fichier.
    "Content-Length": String(file.size),
    "Accept-Ranges": "bytes",
    "Content-Disposition": `inline; filename*=UTF-8''${encodeFileName(media.originalName)}`,
    // Une clé n'est jamais réutilisée et son contenu ne change pas. `private` : le même chemin sert tout
    // fichier à qui a une session, et seulement une photo publique aux autres : aucun cache partagé ne doit garder
    // cette réponse.
    "Cache-Control": "private, max-age=86400",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "sandbox",
  })
  if (file.contentRange) headers.set("Content-Range", file.contentRange)
  if (file.etag) headers.set("ETag", `"${file.etag}"`)
  return headers
}

// GET /api/v1/media?key=photos/1761218400000.webp
// Rend le **contenu** du fichier de cette clé, en flux (pas de JSON, c'est l'exception à la forme des routes) :
// la route retrouve le média (son type, son nom), puis lit l'objet dans le stockage. Elle sert d'adresse stable
// aux photos : pas d'URL signée qui expire, et le serveur garde la main sur l'accès.
//
// **Publique pour ce que le catalogue affiche** : sans session, la route ne sert que les photos actives d'un bien
// en ligne (`MediasServices.getFileByKey`) ; tout autre fichier (photos des employés, documents, biens hors ligne)
// répond 401, comme une clé inconnue, et exige un compte. Le proxy ne la protège pas : il ne garde que `/dashboard`.
//
// Les gros fichiers (vidéos) se lisent **par morceaux** : avec un en-tête `Range: bytes=0-1048575`, la réponse
// est un `206 Partial Content` de cette plage seule (`Content-Range` dit laquelle), sans que le fichier passe
// par la mémoire du serveur. Une plage hors du fichier répond 416 ; un en-tête illisible est ignoré (le
// fichier part entier, 200). Une clé inconnue répond 404.
export async function GET(request: NextRequest) {
  try {
    const { key } = readSearchParams<{ key: string }>(request)
    const result = await MediasServicesImpl.getFileByKey(
      { key, range: request.headers.get("range") },
      request.signal
    )
    return new Response(result.file.body, {
      status: result.file.contentRange ? 206 : 200,
      headers: fileHeaders(result),
    })
  } catch (error) {
    return handleApiError(error)
  }
}
