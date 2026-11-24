import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { ImportPropertyDto } from "@/features/imports/dto/schema"
import { ImportsServicesImpl } from "@/features/imports/services"

// POST /api/v1/import/property
//   { property: { name, tagline, description (document TipTap), categoryName, typeName, isFurnished, chestType, chestCapacity,
//     address, mapView, commercialMode, rentalPrice, salePrice, isOnline, isAvailable, createdAt, updatedAt },
//     photos: [{ originalName, size, mimetype, extension }, …], mediaIds?: string[], dryRun? }
// Reprise d'UN bien de la V1, tel que l'export l'a écrit (`property.json` du dossier des biens de l'outil d'import). Réservée au
// rôle système (`import:run`). Le bien est retrouvé par son **nom** : il existe, ses champs qui diffèrent (et ses photos si elles
// diffèrent) sont mis à jour, sinon il est créé. `isOnline` et `isAvailable` d'un bien existant ne sont jamais touchés.
// Les photos se reconnaissent par nom d'origine et taille : sans `mediaIds`, la réponse `photos-required` dit qu'elles sont à
// envoyer (`POST /api/v1/upload/pictures?prefix=photos/properties`) puis la demande à renvoyer avec les ids des médias.
// Le bien repris inscrit son ajout dans le journal d'audit (« Bien ajouté » : auteur = la session, date = celle de création du bien),
// posée si elle manque, réécrite sinon, y compris pour un bien déjà à jour : `audit` rend `created`, `updated` ou `null` (rien d'écrit).
// Réponses : 201 `{ status: "created", … }` ; 200 `{ status: "updated" | "unchanged" | "photos-required" | "ready", … }` ;
// 400 si la catégorie ou le type est introuvable, ou si le nom est ambigu.
export async function POST(request: NextRequest) {
  try {
    const result = await ImportsServicesImpl.property(
      await readJsonBody<ImportPropertyDto>(request)
    )
    return NextResponse.json(result, {
      status: result.status === "created" ? 201 : 200,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
