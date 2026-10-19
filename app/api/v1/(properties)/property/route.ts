import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreatePropertyDto } from "@/features/properties/dto/schema"
import { PropertiesServicesImpl } from "@/features/properties/services"

// POST /api/v1/property
//   { name, typeId, categoryId, tagline, address, commercialMode, rentalPrice?, salePrice?,
//     photos: [{ id: <id du média>, isCover? }, …], description?, isFurnished?, chestType?,
//     chestCapacity?, mapView?, isOnline?, isAvailable? }
// Les prix demandés sont ceux du mode (l'autre est enregistré à 0). Les photos sont des médias déjà
// envoyés ; la photo marquée `isCover` sert de couverture, sinon la première. 400 si le type, la catégorie ou un
// média est inconnu. Créer avec des photos demande `property:create` et `property:update`.
export async function POST(request: NextRequest) {
  try {
    const property = await PropertiesServicesImpl.create(
      await readJsonBody<CreatePropertyDto>(request)
    )
    return NextResponse.json(property, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
