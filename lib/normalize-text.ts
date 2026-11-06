// Un texte comparable : sans accents, sans casse, sans espaces autour. Pour les recherches faites dans le navigateur.
export function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
}
