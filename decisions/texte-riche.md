# Texte riche (éditeur Markdown de la description d'un bien)

Brique partagée · 18/11/2026 · `components/shared/RichText/`, `hooks/use-rich-text-editor.ts`, `lib/tiptap.ts`,
`lib/tiptap-extensions.ts`, `constants/rich-text.ts` · branche `feat/rich-text-description-bien`

## Décision

- **La description d'un bien se rédige en texte riche, et elle est du Markdown pour l'app.** La modal « Texte de
  présentation » (`PropertyDescriptionModal`) remplace sa zone de texte par `RichTextEditor`. La page, le DTO, la route
  et le formulaire continuent d'échanger une **chaîne** (`description: string`) : c'est maintenant du Markdown. La base
  garde le **document TipTap** (`jsonb`, migrations `0033` / `0034`) : `services.ts` convertit aux deux bouts
  (`markdownToDoc` à l'écriture, `docToMarkdown` à la lecture, `lib/tiptap.ts`). Raison : c'était l'intention de départ
  (« seul `PropertyDescriptionModal` change », `biens.md`) ; aucun autre contrat ne bouge.
- **Un composant réutilisable, sans règle métier** (demandé le 18/11/2026) : `components/shared/RichText/`.
  - `RichTextEditor` : `value` / `onChange` en Markdown (contrôlé), `aria-label`, `hint`, `autoFocus`, `disabled`,
    `classNames` (habillage : `LUX_RICH_TEXT` dans `Inputs/lux-field.ts`, même principe que `LUX_FIELD`). Barre d'outils :
    un **sélecteur de style** (voir ci-dessous), gras, italique, barré, liste à puces, liste numérotée, citation, défaire,
    refaire, et **« Effacer le contenu »** (à droite, grisé sur un texte vide ; « Défaire » le rend, aucune confirmation nécessaire). L'effacement ferme
    le groupe d'historique (`closeHistory`) : ProseMirror fusionne les modifications faites à moins de 500 ms, et sans cela un
    effacement juste après une frappe s'y fondait (« Défaire » ne rendait pas la dernière frappe) — défaut vu dans Chrome,
    invisible sous jsdom, couvert par un test.
  - `RichTextContent` : le rendu en lecture seule d'un Markdown (`react-markdown` + `remark-gfm`), même typographie que
    l'éditeur (`RICH_TEXT_PROSE`). Sans état, utilisable côté serveur. C'est lui que la fiche publique emploie.
  - `useRichTextEditor` (`hooks/`) : l'éditeur TipTap, la lecture / l'émission du Markdown, le collage.
  - `RichTextToolbar`, `RichTextBlockStyleSelect` + `block-style.ts` (le sélecteur), `markdown-paste.ts`
    (`looksLikeMarkdown`), `rich-text-styles.ts`, `remark-small.ts`.
- **Dimensions de la fenêtre de description** (demandé le 18/11/2026) : 42 rem de large (`sm:max-w-2xl`, posé à l'ouverture dans
  `property-description-editor.tsx`, la taille `lg` en faisait 32), zone de saisie de 24 rem au moins (`min-h-96`, posée par
  `property-description-modal.tsx`), qui grandit avec le texte jusqu'à 55 % de la hauteur de l'écran avant de défiler (plafond
  de `RichTextEditor`). La fenêtre fait 636 px de haut : elle tient dans un écran de 768 px.
- **Un sélecteur de style, pas des boutons** (demandé le 18/11/2026) : une liste de **huit choix**, dans cet ordre — Titre 1
  à Titre 6, **Normal**, **Petit** (libellés dans `constants/rich-text.ts`, `RICH_TEXT.blockStyle`). Il montre le style du bloc
  sous le curseur et l'applique au bloc (ou aux blocs de la sélection) ; la zone de saisie reprend le focus à la fermeture
  (`finalFocus`), la frappe suivante y va.
  - Tailles : les titres sont en `em` (1,75 · 1,5 · 1,25 · 1,125 · 1 · 0,875 : ils suivent la taille du texte du conteneur,
    soit 24,5 → 12,25 px dans la fenêtre) ; **Petit = 12 px, la taille `text-xs`**, quel que soit le conteneur ; Normal garde
    la taille du conteneur (14 px dans la fenêtre). Pas de « grand » texte : les titres en font office.
  - **« Petit » n'existe pas en Markdown** : un paragraphe petit s'écrit `<small>…</small>` (`lib/rich-text-syntax.ts`),
    la balise HTML enveloppant tout le paragraphe — la mise en forme intérieure est gardée (`<small>Un **grand** texte</small>`).
    C'est le seul HTML que l'éditeur écrive. Trois endroits s'accordent : le paragraphe `SmallParagraph` et l'élément de
    liste `SmallListItem` (`lib/tiptap-extensions.ts`, reconnaissance **sur les jetons** de Markdown, pas dans le DOM : sans DOM,
    sur le serveur, le HTML brut resterait du texte) et le plugin `remarkSmall` du rendu public. Le petit texte d'une liste
    ou d'une citation fait l'aller-retour. Une balise non refermée, au milieu d'une phrase, ou avec un attribut
    (`<small onclick=…>`) n'est **pas** un petit texte : elle reste du texte.
  - Dans le rendu public, une liste « serrée » retire le `<p>` de ses éléments (et son attribut) : `remarkSmall` marque
    l'élément « espacé » pour le garder.
- **Compatible Markdown, dans les deux sens** : `@tiptap/markdown` lit et écrit le Markdown (`contentType: "markdown"`,
  `getMarkdown()`). Saisi : `**gras**`, `*italique*`, `~~barré~~`, `# titre`, `- liste`, `1. liste`, `> citation`
  se mettent en forme à la frappe. Collé : un **texte brut** qui ressemble à du Markdown est lu comme tel ; un contenu
  HTML collé (copié d'une page) garde le comportement de TipTap.
- **Une seule liste d'extensions pour l'éditeur et le serveur** (`createRichTextExtensions`, `lib/tiptap-extensions.ts`) :
  `StarterKit` sans `underline` (le Markdown n'a pas de souligné, il serait perdu à l'enregistrement), les six niveaux de
  titre (`#` à `######`), le paragraphe et l'élément de liste « petit texte », liens non cliquables dans l'éditeur (adresses saisies : liens automatiques), plus `Markdown`.
- **Aucune limite de longueur** (décidé le 18/11/2026) : la limite de 2 000 caractères du DTO (`PROPERTY_DESCRIPTION_MAX_LENGTH`)
  est supprimée, ainsi que le compteur ; l'éditeur n'en a plus l'option. L'avertissement « au-dessus des 2000 de la V2 » de
  l'import V1 (`database/import-v1/`, ignoré par git) est retiré avec. Rien ne borne plus la taille d'une description :
  si un plafond revient, il se pose dans `features/properties/dto/schema.ts`.
- **Sous la ligne du formulaire : le nombre de caractères, pas un aperçu** (demandé le 18/11/2026). L'aperçu du texte est
  supprimé ; « 15 caractères » (« 1 caractère », « 2 171 caractères ») compte le texte que l'on lit — sans la syntaxe Markdown
  (`markdownToPlainText`) ni les sauts entre blocs —, et rien ne s'affiche sans texte. Texte : `PROPERTY.form.descriptionCount`.
- **La fiche publique rend le Markdown** (`RichTextContent`) : le HTML brut n'est jamais interprété (il s'affiche comme du
  texte), les adresses `javascript:` sont écartées par `react-markdown`, les images ne sont pas rendues, les liens
  s'ouvrent dans un autre onglet (`noopener noreferrer nofollow`).

## Ce que ça coûte (à savoir)

- **Le Markdown ne dit pas tout** : l'alignement, les couleurs et le souligné d'une description reprise de la V1 (TipTap)
  **disparaissent dès qu'on la modifie** dans la modal (elle est relue en Markdown, puis réécrite). Un bien dont on ne
  touche pas à la description n'est jamais réécrit (`PropertiesServicesImpl.update`). Les dépendances
  `@tiptap/extension-text-align` et `@tiptap/extension-text-style` ne sont donc pas utilisées ; un nœud inconnu d'un
  document V1 est écarté à la conversion (son texte aussi).
- **Le HTML brut d'un Markdown se lit autrement avec ou sans DOM** : sur le serveur il reste du texte, dans le navigateur
  `@tiptap/markdown` le passe au schéma (`<b>` : gras, `<script>` : jeté). Rien d'autre qu'un nœud du schéma n'entre dans le
  document ; le test de `lib/` tourne en environnement `node` pour coller au serveur.
- **`textToDoc` reste** (`lib/tiptap.ts`) : la reprise des fiches V1 en texte brut (`database/import-v1/`) ne doit pas lire
  son texte comme du Markdown (un `-` en début de ligne n'est pas une liste).
- **Le composant se monte après le premier rendu** (`immediatelyRender: false`, pour ne rien rendre côté serveur) : un test
  attend la zone de saisie avec `findByRole`. jsdom ne mesure rien : `vitest.setup.ts` pose un `Range.getClientRects`, et
  `components/shared/RichText/tests/write-rich-text.ts` simule une saisie (jsdom ne tape pas dans un `contenteditable`).

## À faire / ouvert

- Le rendu public écrit les titres tels qu'ils sont saisis : un « Titre 1 » devient un `h1`, alors que la fiche en a déjà un
  (le nom du bien) et que la section est un `h2`. Pour la hiérarchie du plan (SEO, lecteurs d'écran), les décaler d'un ou deux
  niveaux dans `RichTextContent`.
- Le retour du focus après le choix d'un style n'est vérifié que dans Chrome : jsdom ne termine pas la fermeture de la liste
  Base UI (`aria-expanded` reste à `true`), donc les tests du sélecteur font un seul choix chacun.
- Pas de bouton « lien » dans la barre (les adresses saisies deviennent des liens, un `[texte](url)` collé est gardé).
- Pas de texte d'invite dans l'éditeur vide (il demande l'extension `Placeholder` de `@tiptap/extensions`, non installée).
- Au repli de la barre sur mobile (deux lignes), un séparateur reste seul en bout de première ligne.

## Recette (18/11/2026)

Faite dans Chrome sur `/dashboard/properties/editor` (ordinateur 1440 px et mobile 390 px, sans rien enregistrer) : saisie au
clavier (règles `##`, `**`, `*`, `~~`, `-`), collage d'un Markdown, « Effacer » puis « Défaire », texte de plus de 10 000
caractères accepté, aucune erreur console, pas de défilement horizontal. Les tests jsdom (`components/shared/RichText/tests/`,
`lib/tests/tiptap.test.ts`, `property-description-modal.test.tsx`…) ne voient ni la mise en page ni l'historique réel.
