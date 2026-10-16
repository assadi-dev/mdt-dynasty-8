import { environmentManager, QueryClient } from "@tanstack/react-query"

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // En SSR, un staleTime > 0 évite de refetcher dès l'hydratation côté client.
        staleTime: 60 * 1000,
      },
    },
  })
}

let browserQueryClient: QueryClient | undefined

// Serveur : un client par requête (prefetch + dehydrate dans les Server Components).
// Navigateur : un singleton, pour ne pas le perdre si React suspend au premier rendu.
export function getQueryClient() {
  if (environmentManager.isServer()) return makeQueryClient()
  if (!browserQueryClient) browserQueryClient = makeQueryClient()
  return browserQueryClient
}
