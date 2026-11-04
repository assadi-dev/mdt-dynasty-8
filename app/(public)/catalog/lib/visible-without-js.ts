// Motion écrit l'état de départ d'une animation d'entrée dans le HTML du serveur : sans JavaScript, personne ne
// le lèverait et le texte resterait invisible. À poser sur chaque élément animé du catalogue public (le Hero, et
// les sections qui apparaissent au défilement).
export const VISIBLE_WITHOUT_JS =
  "[@media(scripting:none)]:transform-none! [@media(scripting:none)]:opacity-100!"
