import type { McpServer } from "@modelcontextprotocol/server"

import { MAX_PAGE_SIZE } from "@/core/params"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { TRANSACTION_STATUSES } from "@/features/transactions/dto/schema"
import {
  TRANSACTION_COMMERCIAL_MODES,
  TRANSACTION_TYPE_NO_ZONE,
} from "@/features/transaction-types/dto/schema"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"
import { ZonesServicesImpl } from "@/features/zones/services"
import { userFacingMessage } from "@/lib/http-error-message"

import {
  MCP_COMMERCIAL_MODE_LABELS,
  MCP_STATUS_LABELS,
  mcpGetFilterOptionsInputSchema,
} from "../dto/schema"
import { errorToolResult, jsonToolResult } from "./tool-result"

type Unavailable = { section: string; reason: string }

// Une section que le rôle du compte n'a pas le droit de lire (secteurs, marges…) n'empêche pas les autres : elle est
// rendue `null` et nommée dans `unavailable`, avec le message du refus. Toute autre erreur (une panne) remonte.
function readSection<T>(
  section: string,
  result: PromiseSettledResult<T>,
  unavailable: Unavailable[]
): T | null {
  if (result.status === "fulfilled") return result.value
  const reason = userFacingMessage(result.reason)
  if (!reason) throw result.reason
  unavailable.push({ section, reason })
  return null
}

// Les valeurs des filtres de `list_transactions` : un modèle ne peut pas deviner les identifiants des secteurs, des
// marges, des types et des catégories. Chaque section est lue par le service de sa feature, avec la permission de la
// feature (`zone:read`, `transaction-type:read`) ; les types et catégories de biens sont ceux que le catalogue montre (publics).
export function registerGetFilterOptionsTool(server: McpServer) {
  server.registerTool(
    "get_filter_options",
    {
      title: "Lire les valeurs des filtres",
      description:
        "Rend les valeurs que les filtres de `list_transactions` et `list_client_transactions` acceptent : les statuts et les modes avec leur libellé, les secteurs (zones), les types de transaction (les marges, avec leur mode, leur sens, leur pourcentage et leur secteur), les types et les catégories de biens, chacun avec son identifiant. À appeler avant de filtrer par identifiant. `noZoneValue` est la valeur de `zoneIds` qui garde aussi les transactions sans secteur. Une section que le rôle ne peut pas lire est `null` et expliquée dans `unavailable`.",
      inputSchema: mcpGetFilterOptionsInputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      try {
        const [zones, transactionTypes, propertyTypes, propertyCategories] =
          await Promise.allSettled([
            ZonesServicesImpl.collections({
              pageSize: MAX_PAGE_SIZE,
              orderBy: "name",
              orderDirection: "asc",
            }),
            TransactionTypesServicesImpl.collections({
              pageSize: MAX_PAGE_SIZE,
              orderBy: "name",
              orderDirection: "asc",
            }),
            PropertyTypesServicesImpl.visible(),
            PropertyCategoriesServicesImpl.visible(),
          ])

        const unavailable: Unavailable[] = []
        const zonePage = readSection("zones", zones, unavailable)
        const typePage = readSection(
          "transactionTypes",
          transactionTypes,
          unavailable
        )

        // Plus de lignes que la page : le modèle doit le savoir plutôt que croire la liste complète.
        const truncated = [
          zonePage && zonePage.total > zonePage.items.length ? "zones" : null,
          typePage && typePage.total > typePage.items.length
            ? "transactionTypes"
            : null,
        ].filter((section) => section !== null)

        return jsonToolResult({
          statuses: TRANSACTION_STATUSES.map((value) => ({
            value,
            label: MCP_STATUS_LABELS[value],
          })),
          commercialModes: TRANSACTION_COMMERCIAL_MODES.map((value) => ({
            value,
            label: MCP_COMMERCIAL_MODE_LABELS[value],
          })),
          noZoneValue: TRANSACTION_TYPE_NO_ZONE,
          zones: zonePage?.items.map(({ id, name }) => ({ id, name })) ?? null,
          transactionTypes:
            typePage?.items.map(
              ({ id, name, commercialMode, operator, value, zone }) => ({
                id,
                name,
                commercialMode,
                operator,
                value,
                zone,
              })
            ) ?? null,
          propertyTypes: readSection(
            "propertyTypes",
            propertyTypes,
            unavailable
          ),
          propertyCategories: readSection(
            "propertyCategories",
            propertyCategories,
            unavailable
          ),
          truncated,
          unavailable,
        })
      } catch (error) {
        return errorToolResult(error)
      }
    }
  )
}
