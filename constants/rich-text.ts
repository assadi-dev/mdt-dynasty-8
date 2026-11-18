// Textes du composant de texte riche (`components/shared/RichText/`) : sa barre d'outils et son sélecteur de style.
export const RICH_TEXT = {
  toolbar: {
    label: "Mise en forme",
    bold: "Gras",
    italic: "Italique",
    strike: "Barré",
    bulletList: "Liste à puces",
    orderedList: "Liste numérotée",
    blockquote: "Citation",
    // « Défaire » / « Refaire » : « Annuler » est déjà le bouton qui ferme la plupart des fenêtres.
    undo: "Défaire",
    redo: "Refaire",
    // Efface tout le texte (« Défaire » le rend).
    clear: "Effacer le contenu",
  },
  // Le sélecteur de style du bloc sous le curseur, dans l'ordre de la liste. « Petit » : 12 px (`text-xs`).
  blockStyle: {
    label: "Style du texte",
    h1: "Titre 1",
    h2: "Titre 2",
    h3: "Titre 3",
    h4: "Titre 4",
    h5: "Titre 5",
    h6: "Titre 6",
    paragraph: "Normal",
    small: "Petit",
  },
} as const
