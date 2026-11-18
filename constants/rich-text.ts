// Textes du composant de texte riche (`components/shared/RichText/`) : sa barre d'outils et son compteur.
export const RICH_TEXT = {
  toolbar: {
    label: "Mise en forme",
    bold: "Gras",
    italic: "Italique",
    strike: "Barré",
    heading2: "Titre",
    heading3: "Sous-titre",
    bulletList: "Liste à puces",
    orderedList: "Liste numérotée",
    blockquote: "Citation",
    // « Défaire » / « Refaire » : « Annuler » est déjà le bouton qui ferme la plupart des fenêtres.
    undo: "Défaire",
    redo: "Refaire",
    // Efface tout le texte (« Défaire » le rend).
    clear: "Effacer le contenu",
  },
} as const
