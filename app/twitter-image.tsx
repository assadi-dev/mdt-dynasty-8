import {
  OPEN_GRAPH_IMAGE,
  renderOpenGraphImage,
} from "@/lib/open-graph-image"

// Image Twitter / X (balises `twitter:image*`) : la même carte que `opengraph-image.tsx`.
export const alt = OPEN_GRAPH_IMAGE.alt
export const size = OPEN_GRAPH_IMAGE.size
export const contentType = OPEN_GRAPH_IMAGE.contentType

export default function Image() {
  return renderOpenGraphImage()
}
