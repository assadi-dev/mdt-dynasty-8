import type {
  PublicDecorator,
  PublicDecorators,
} from "@/features/decorators/dto/schema"

// Données fictives de la section « Les signatures » (maquette `hSAsy`) : les huit derniers décorateurs inscrits, **pour
// prévisualiser la section** (cf. maquette/decisions/accueil-catalogue.md §15). La section lit la base par défaut
// (`DecoratorsServicesImpl.latest()`) ; `NEXT_PUBLIC_USE_SIGNATURES_MOCK=true` la remplace par ces données, sans base : la
// base de dev n'a que deux décorateurs, huit cartes se jugent mieux. Elles ont la forme exacte de `GET /api/v1/decorators/latest`.
// Il n'est importé que par `services/decorators.api.ts`.

// Un décorateur de la liste : `slug` nomme son identifiant et son portrait (`public/mocks/decorators/<slug>.jpg` : ceux de
// la maquette et des essais qui l'ont précédée, recompressés).
function decorator(
  slug: string,
  firstName: string,
  lastName: string,
  decorationType: string
): PublicDecorator {
  return {
    id: `signature-${slug}`,
    firstName,
    lastName,
    decorationType,
    photoUrl: `/mocks/decorators/${slug}.jpg`,
  }
}

// Du plus récemment inscrit au plus ancien, comme la route (`createdAt` décroissant). Les quatre premiers sont ceux de la
// maquette, dans son ordre. Tous ont leur portrait : le cas « sans photo » (les initiales) se voit sur les vrais décorateurs.
const SIGNATURES: PublicDecorators = [
  decorator("lea-fontaine", "Léa", "Fontaine", "Méditerranéen chaleureux"),
  decorator("marcus-reyes", "Marcus", "Reyes", "Minimalisme contemporain"),
  decorator("amira-souad", "Amira", "Souad", "Éclectique de luxe"),
  decorator("julien-vasseur", "Julien", "Vasseur", "Classique revisité"),
  decorator("camille-roche", "Camille", "Roche", "Bohème raffiné"),
  decorator("etienne-marchand", "Étienne", "Marchand", "Art déco revisité"),
  decorator("theo-brandt", "Théo", "Brandt", "Scandinave épuré"),
  decorator("ines-moreau", "Inès", "Moreau", "Maximalisme coloré"),
]

// Async, comme la route : l'appelant ne voit pas la différence. Une copie, pour qu'un test qui modifie la liste
// n'abîme pas le suivant.
async function collections(): Promise<PublicDecorators> {
  return SIGNATURES.map((decorator) => ({ ...decorator }))
}

export const SignaturesMock = { collections }
