import type { Client, UpdateClientDto } from "@/features/clients/dto/schema"

// Ce que `updateClientApi` reçoit : l'id part dans l'URL, le reste dans le corps.
export type UpdateClientInput = UpdateClientDto & { id: string }

// Ce que l'utilisateur connecté peut faire sur les clients. Calculé côté serveur (`page.tsx`) :
// la page masque les actions refusées, mais c'est l'API qui les refuse vraiment.
export type ClientAbilities = {
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
}

// La fenêtre du formulaire : ouverte ou non, et le client qu'elle modifie (absent = ajout).
// Fermée, elle garde son dernier client pour que le contenu reste le temps de l'animation.
export type ClientFormTarget = {
  open: boolean
  client?: Client
}

// La confirmation de suppression : ouverte ou non, et les clients visés (un seul pour une action
// de ligne, plusieurs pour une sélection). Fermée, elle garde ses derniers clients.
export type ClientDeleteTarget = {
  open: boolean
  clients: Client[]
}
