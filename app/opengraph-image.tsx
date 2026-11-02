import {
  OPEN_GRAPH_IMAGE,
  renderOpenGraphImage,
} from "@/lib/open-graph-image"

// Image Open Graph du site (balises `og:image*`), héritée par toutes les pages : la carte de
// partage de `lib/open-graph-image.tsx`. Les pages connectées sont en `noindex`, mais un lien
// collé dans une messagerie affiche quand même la carte.
export const alt = OPEN_GRAPH_IMAGE.alt
export const size = OPEN_GRAPH_IMAGE.size
export const contentType = OPEN_GRAPH_IMAGE.contentType

export default function Image() {
  return renderOpenGraphImage()
}
