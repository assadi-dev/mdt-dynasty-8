// L'application cliente que l'employé s'apprête à autoriser (Claude, ChatGPT…), telle que la publie son
// Client ID Metadata Document : seul le nom s'affiche sur la page d'autorisation.
export type McpClientInfo = { name: string | null }

export interface IMcpReadRepository {
  // Le nom public du client OAuth `clientId` ; `name: null` s'il est inconnu, désactivé ou sans nom. Lit au nom de
  // la session en cours (le serveur d'autorisation l'exige) : ne lève jamais, la page d'autorisation reste utilisable.
  findPublicClient(clientId: string): Promise<McpClientInfo>
}
