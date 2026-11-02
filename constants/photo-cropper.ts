// Textes du recadrage d'une photo (`components/shared/PhotoCropper/`, `hooks/use-photo-cropper.ts`), communs
// aux pages qui en ont un : décorateurs, puis employés et « Mon profil ».
export const PHOTO_CROPPER = {
  // La zone de dépôt, comme celle des photos d'un bien : un clic l'ouvre, on y glisse une image, on y colle
  // (la zone a le focus).
  dropzone: {
    title: "Cliquez ou glissez votre photo ici",
    paste: "Vous pouvez aussi coller votre photo dans la zone",
    // « JPG · PNG · WebP · AVIF · 5 Mo maximum » : la taille vient de la limite de l'envoi.
    formats: "JPG · PNG · WebP · AVIF",
    maxSize: "maximum",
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
  // La pastille posée sur le cadre : le format de la photo.
  ratio: "Portrait 3:4",
  ratioSquare: "Carré 1:1",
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
