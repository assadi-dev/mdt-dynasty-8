"use client"

import { useQuery } from "@tanstack/react-query"

import { fetchLinkFrameApi } from "../services/links.api"
import { LINKS } from "../services/links.queries"

// Le lien s'affiche-t-il dans le navigateur intégré ? `enabled` faux : pas de requête (le lien n'est
// pas encore chargé, ou son adresse en `http://` suffit à le refuser). Pas de rechargement au
// retour sur la fenêtre : la page affichée ne doit pas se redessiner pour une simple vérification.
export function useFetchLinkFrame(id: string, enabled: boolean) {
  return useQuery({
    queryKey: LINKS.frame(id),
    queryFn: ({ signal }) => fetchLinkFrameApi(id, signal),
    enabled,
    refetchOnWindowFocus: false,
  })
}
