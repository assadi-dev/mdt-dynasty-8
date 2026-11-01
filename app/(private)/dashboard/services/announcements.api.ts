import { AnnouncementsMock } from "../mocks/announcements.mock"

// Les annonces de l'agence. Il n'existe pas encore de route d'API : la page lit le mock. Le jour où elle existe,
// seuls ce fichier et `mocks/` changent (l'appel réseau remplace `AnnouncementsMock.list`, même forme).
export const fetchAnnouncementsApi = () => AnnouncementsMock.list()
