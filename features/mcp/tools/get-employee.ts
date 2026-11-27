import type { McpServer } from "@modelcontextprotocol/server"

import { EmployeesServicesImpl } from "@/features/employees/services"

import { mcpGetEmployeeInputSchema } from "../dto/schema"
import { employeeResult } from "./employee-result"
import { errorToolResult, jsonToolResult } from "./tool-result"

// `employee:read`, vérifié par `EmployeesServicesImpl.getById` au nom du compte du jeton.
export function registerGetEmployeeTool(server: McpServer) {
  server.registerTool(
    "get_employee",
    {
      title: "Lire un employé",
      description:
        "Rend la fiche d'un employé de l'agence immobilière Dynasty 8 à partir de son identifiant : prénom, nom, genre, date de naissance, téléphone, IBAN, secteurs, zones d'affectation, compte de connexion (identifiant, grade, suspendu ou non), photo ou non, dates. L'identifiant vient de `list_employees` (pour retrouver un employé par son nom, son téléphone ou son IBAN, utiliser son paramètre `search`) ou du champ `seller.id` d'une transaction.",
      inputSchema: mcpGetEmployeeInputSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      try {
        return jsonToolResult(
          employeeResult(await EmployeesServicesImpl.getById(id))
        )
      } catch (error) {
        return errorToolResult(error)
      }
    }
  )
}
