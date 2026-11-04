import type {
  PublicDecorator,
  PublicDecorators,
} from "@/features/decorators/dto/schema"

// Données fictives de la section « Les signatures » (maquette `hSAsy`) : les dix derniers décorateurs inscrits, en
// attendant la lecture publique `latest` de la feature `decorators` (cf. maquette/decisions/accueil-catalogue.md §15).
// Elles ont la forme exacte de la future route : le jour où elle existe, seuls ce dossier et
// `services/decorators.api.ts` changent.
//
// **Le mock est la voie par défaut** : la route n'existe pas encore. `NEXT_PUBLIC_USE_SIGNATURES_MOCK=false` appelle la
// vraie. Il n'est importé que par `services/decorators.api.ts`.
export const USE_SIGNATURES_MOCK =
  process.env.NEXT_PUBLIC_USE_SIGNATURES_MOCK !== "false"

// Un décorateur de la liste : `slug` nomme son identifiant et, s'il a une photo, son portrait
// (`public/mocks/decorators/<slug>.jpg` : ceux de la maquette et des essais qui l'ont précédée, recompressés).
function decorator(
  slug: string,
  firstName: string,
  lastName: string,
  decorationType: string,
  withPhoto = true
): PublicDecorator {
  return {
    id: `signature-${slug}`,
    firstName,
    lastName,
    decorationType,
    photoUrl: withPhoto ? `/mocks/decorators/${slug}.jpg` : null,
  }
}

// Du plus récemment inscrit au plus ancien, comme la route (`createdAt` décroissant). Les quatre premiers sont ceux de la
// maquette, dans son ordre. **Les deux derniers n'ont pas de photo** : elle est facultative sur la fiche d'un décorateur,
// la carte montre alors ses initiales.
const SIGNATURES: PublicDecorators = [
  decorator("lea-fontaine", "Léa", "Fontaine", "Méditerranéen chaleureux"),
  decorator("marcus-reyes", "Marcus", "Reyes", "Minimalisme contemporain"),
  decorator("amira-souad", "Amira", "Souad", "Éclectique de luxe"),
  decorator("julien-vasseur", "Julien", "Vasseur", "Classique revisité"),
  decorator("camille-roche", "Camille", "Roche", "Bohème raffiné"),
  decorator("etienne-marchand", "Étienne", "Marchand", "Art déco revisité"),
  decorator("theo-brandt", "Théo", "Brandt", "Scandinave épuré"),
  decorator("ines-moreau", "Inès", "Moreau", "Maximalisme coloré"),
  decorator("nina-rossi", "Nina", "Rossi", "Industriel chic", false),
  decorator("hugo-delmas", "Hugo", "Delmas", "Japandi lumineux", false),
]

// Async, comme la route : l'appelant ne voit pas la différence. Une copie, pour qu'un test qui modifie la liste
// n'abîme pas le suivant.
async function collections(): Promise<PublicDecorators> {
  return SIGNATURES.map((decorator) => ({ ...decorator }))
}

export const SignaturesMock = { collections }
