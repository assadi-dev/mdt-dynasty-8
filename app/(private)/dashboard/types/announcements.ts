// Une annonce de l'agence (la carte « Annonces » du tableau de bord). Pas encore de table ni de route : la page lit
// des données simulées (`mocks/announcements.mock.ts`, cf. `maquette/decisions/bo-dashboard.md`).
export type AnnouncementKind = "megaphone" | "bell"

export type Announcement = {
  id: string
  title: string
  message: string
  // L'icône de la ligne.
  kind: AnnouncementKind
  createdAt: Date
  // Pas encore lue : comptée dans la pastille « N nouvelles ».
  isNew: boolean
}
