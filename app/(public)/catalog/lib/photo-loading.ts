// Les premières cartes d'une grille sont à l'écran dès l'arrivée : leur photo ne doit pas attendre (`next/image` diffère
// tout par défaut, alors que c'est la plus grande chose à afficher). Quatre : une rangée sur grand écran, deux sur
// mobile. Seule la première passe devant le reste sur le réseau : en mettre quatre en tête les ferait se disputer la
// bande passante.
const FIRST_CARDS = 4

export type PhotoLoading = {
  loading?: "eager"
  fetchPriority?: "high"
}

export function toPhotoLoading(index: number): PhotoLoading {
  return {
    loading: index < FIRST_CARDS ? "eager" : undefined,
    fetchPriority: index === 0 ? "high" : undefined,
  }
}
