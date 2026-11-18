// La typographie du texte riche, **commune à l'éditeur et au rendu** : ce qu'on écrit dans `RichTextEditor` est lu à
// l'identique par `RichTextContent`. Les balises sont stylées depuis le conteneur (variantes arbitraires de Tailwind),
// la couleur est celle du texte (`currentColor`) : le composant ne porte aucun thème.
//
// - six niveaux de titre, en `em` (ils suivent la taille du texte du conteneur) : 1,75 · 1,5 · 1,25 · 1,125 · 1 · 0,875 ;
// - le « petit texte » (`<p data-size="small">`) fait 12 px (`text-xs`), quelle que soit la taille du conteneur.
export const RICH_TEXT_PROSE = [
  // Espacement vertical : un écart entre blocs, rien avant le premier.
  "[&>*+*]:mt-3 [&>:first-child]:mt-0",
  "[&_li]:mt-1 [&_li>p]:m-0 [&_li>ul]:mt-1 [&_li>ol]:mt-1",
  // Titres : taille, puis graisse et interligne communs, puis l'écart avant un titre.
  "[&_h1]:text-[1.75em] [&_h2]:text-[1.5em] [&_h3]:text-[1.25em] [&_h4]:text-[1.125em] [&_h5]:text-[1em] [&_h6]:text-[0.875em]",
  "[&_h1]:leading-tight [&_h2]:leading-tight [&_h3]:leading-snug [&_h4]:leading-snug [&_h5]:leading-snug [&_h6]:leading-snug",
  "[&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_h4]:font-semibold [&_h5]:font-semibold [&_h6]:font-semibold",
  "[&>h1:not(:first-child)]:mt-6 [&>h2:not(:first-child)]:mt-6 [&>h3:not(:first-child)]:mt-5 [&>h4:not(:first-child)]:mt-5 [&>h5:not(:first-child)]:mt-4 [&>h6:not(:first-child)]:mt-4",
  // Petit texte.
  "[&_p[data-size=small]]:text-xs",
  // Listes, citation, filet.
  "[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5",
  "[&_blockquote]:border-l-2 [&_blockquote]:border-current/30 [&_blockquote]:pl-4 [&_blockquote]:italic",
  "[&_hr]:my-5 [&_hr]:border-current/20",
  // En ligne.
  "[&_strong]:font-semibold [&_a]:underline [&_a]:underline-offset-2",
  "[&_code]:rounded-sm [&_code]:bg-current/10 [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em]",
  "[&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-current/10 [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0",
].join(" ")
