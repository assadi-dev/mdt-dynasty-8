// L'adresse d'un fichier du stockage pour un `<img>` ou un `<video>` : `GET /api/v1/media?key=` rend son contenu
// (`app/api/v1/(medias)/media/route.ts`). Une adresse **stable** (elle n'expire pas, contrairement à une URL signée
// de S3), relative (le navigateur envoie son cookie de session, que la route exige) et sans calcul : une simple
// chaîne, qu'une page de cent biens écrit sans aucun appel au stockage. La clé est celle de `medias.key`
// (« photos/1761218400000.webp »).
export const MEDIA_URL = "/api/v1/media"

export const toMediaUrl = (key: string) =>
  `${MEDIA_URL}?key=${encodeURIComponent(key)}`
