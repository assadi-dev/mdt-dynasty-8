// Textes du recadrage d'une photo (`components/shared/PhotoCropper/`, `hooks/use-photo-cropper.ts`), communs
// aux pages qui en ont un : décorateurs, puis employés et « Mon profil ».
export const PHOTO_CROPPER = {
  dropzone: {
    title: "Glissez une image ici ou collez-la (Ctrl / ⌘ + V)",
    browse: "Parcourir",
    // « JPG, PNG, WebP ou AVIF · 5 Mo au plus » : la taille vient de la limite de l'envoi.
    formats: "JPG, PNG, WebP ou AVIF",
    maxSize: "au plus",
  },
  canvas: {
    label: "Recadrage de la photo",
  },
  tools: {
    label: "Outils de recadrage",
    rotate: "Pivoter de 90°",
    zoomIn: "Zoom avant",
    zoomOut: "Zoom arrière",
    reset: "Réinitialiser le recadrage",
  },
  // La pastille posée sur le cadre : le format du portrait.
  ratio: "Portrait 3:4",
  preview: {
    title: "Aperçu",
  },
  file: "Fichier",
  remove: "Retirer la photo",
  error: {
    type: "Format non accepté : JPG, PNG, WebP ou AVIF.",
    // « L'image dépasse 5 Mo. » : la taille est ajoutée par le hook.
    size: "L'image dépasse",
    crop: "Impossible de recadrer la photo.",
  },
} as const
