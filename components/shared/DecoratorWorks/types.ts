// Ce que la fiche des réalisations affiche, au back-office comme au catalogue. Des formes plates : un composant
// partagé ne connaît pas la feature.
export type WorksProfile = {
  firstName: string
  lastName: string
  photoUrl: string | null
  decorationType: string
  experience?: string
  averageCreationTime?: string
}

export type WorkImage = { id: string; url: string }
