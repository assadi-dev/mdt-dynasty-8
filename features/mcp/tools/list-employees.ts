import type { McpServer } from "@modelcontextprotocol/server"

import { EmployeesServicesImpl } from "@/features/employees/services"

import {
  MCP_PAGE_SIZE_DEFAULT,
  mcpListEmployeesInputSchema,
} from "../dto/schema"
import { employeeResult } from "./employee-result"
import { errorToolResult, jsonToolResult } from "./tool-result"

// `employee:read`, vérifié par `EmployeesServicesImpl.collections` au nom du compte du jeton. Comme la page Employés,
// la liste ne montre jamais les comptes du rôle système (Admin).
export function registerListEmployeesTool(server: McpServer) {
  server.registerTool(
    "list_employees",
    {
      title: "Lister les employés",
      description:
        "Liste les employés de l'agence immobilière Dynasty 8 (prénom, nom, genre, date de naissance, téléphone, IBAN, secteurs, zones d'affectation, compte de connexion avec son grade et sa suspension, photo ou non), avec recherche, filtres (statut, grade, zone, secteur), tri et pagination. Les comptes administrateurs n'y figurent pas. Renvoie { items, total, page, pageSize, pageCount } : `total` compte tous les employés qui correspondent, pas seulement la page. Les filtres par identifiant (grades, zones) se lisent avec `get_filter_options`.",
      inputSchema: mcpListEmployeesInputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (input) => {
      try {
        const page = await EmployeesServicesImpl.collections({
          pageSize: MCP_PAGE_SIZE_DEFAULT,
          ...input,
        })
        return jsonToolResult({
          ...page,
          items: page.items.map(employeeResult),
        })
      } catch (error) {
        return errorToolResult(error)
      }
    }
  )
}
