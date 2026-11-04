# Identité du site : favicon, PWA, indexation et image de partage

**Statut** : en place (PR #22 pour la première version) ; manifest, captures et fond de page complétés le 03/11/2026
**Date** : 2026-11-02, mis à jour le 2026-11-03
**Code** : `app/favicon.ico`, `app/icon.png`, `app/apple-icon.png`, `public/icons/`, `public/screenshots/`,
`app/manifest.ts`, `app/robots.ts`, `app/opengraph-image.tsx`, `app/twitter-image.tsx`,
`lib/open-graph-image.tsx`, `core/pwa.ts`, `lib/no-index-metadata.ts` (`NO_INDEX_METADATA`), `app/layout.tsx`,
`app/globals.css` (fond de `html` / `body`)

## Décision

### Favicon et icônes
- **Les icônes viennent du logo du projet, `public/logo.png`, sans son texte** : on garde le toit, la cheminée
  et le soleil doré, et on coupe « DYNASTY 8 » (le texte commence à la ligne 284 de l'image). Elles sont posées
  sur le fond `lux-ink` (#0b0908), car le blanc du logo disparaît sur fond clair.
- Une première version générée par IA (OpenArt) a été **écartée** à la demande de l'utilisateur : l'icône doit
  reprendre le vrai logo.
- Fichiers produits, en suivant les conventions de Next :

| Fichier | Taille | Rôle |
|---|---|---|
| `app/favicon.ico` | 16, 32, 48 px | onglet du navigateur ; les PNG internes doivent être **en RGBA**, sinon Next refuse le fichier (« The PNG is not in RGBA format ») |
| `app/icon.png` | 512 px | `<link rel="icon">` |
| `app/apple-icon.png` | 180 px | écran d'accueil iOS |
| `public/icons/icon-16.png`, `icon-32.png`, `icon-144.png`, `icon-180.png`, `icon-192.png`, `icon-512.png` | 16 à 512 px | icônes de la PWA (`purpose: any`) ; Chrome exige au moins une icône de 144 px ou plus |
| `public/icons/favicon.ico` | 16, 32, 48 px | copie du favicon, déclarée dans le manifest |
| `public/icons/icon-maskable-512.png` | 512 px | icône Android (`maskable`) : logo à 70 % de la largeur, pour rester dans la zone sûre |

### Manifest PWA (`app/manifest.ts`)
- Servi à `/manifest.webmanifest` ; Next ajoute la balise `<link rel="manifest">`.
- Nom `ENV.APP_NAME`, nom court « D8 » (`PWA_SHORT_NAME`), `lang: fr`, `display: standalone`,
  `display_override: window-controls-overlay, minimal-ui, fullscreen`.
- **`start_url: "/"`** : l'app installée s'ouvre à la racine. Depuis le 04/11/2026, `/` **est**
  l'accueil du catalogue public (`app/(public)/page.tsx`) — ce n'est plus un redirect vers le tableau
  de bord (cf. `maquette/decisions/accueil-catalogue.md` §2) ; un compte du BO y accède par un lien
  vers `/dashboard`. (La toute première version pointait directement `APP_PAGES.dashboard.path`, puis
  un redirect transitoire du 03/11/2026 au 04/11/2026.)
- **Bouton d'installation** : « Installer le MDT » dans l'onglet Préférences de « Mon profil » (cf. `profil.md`).
- Couleurs, description et chemins des icônes dans `core/pwa.ts`. La même couleur sert au `viewport`
  (`themeColor`) du root layout, pour la barre du navigateur.
- **Captures d'écran** (`screenshots`, `PWA_SCREENSHOTS`) : une **large** (`form_factor: wide`, 1280 × 720) et une
  **étroite** (`narrow`, 824 × 1830), en WebP dans `public/screenshots/`. Chrome les exige pour sa fenêtre
  d'installation enrichie (DevTools › Application › Manifest : « Richer PWA install UI won't be available… »).
  Elles montrent le tableau de bord pris en local avec le compte QA, **compte anonymisé** (« Employé Dynasty », sans
  photo) et **outils de dev masqués** (indicateur Next, console TanStack Query) : ne jamais y laisser un vrai nom
  ni une vraie photo d'employé.

### Indexation (`app/robots.ts` + `noindex`)
- **Seules les pages publiques sont indexables** : le catalogue (`/`) et la connexion (`/connexion`).
- `robots.txt` exclut `/dashboard`, `/admin/accounts`, `/admin/roles`, `/admin/audit-logs`, `/profil`,
  `/creer-admin` et `/api/`, **sauf `/api/v1/media`**, qui sert sans compte les photos du catalogue.
- Les layouts `(private)` et `(setup)` posent aussi `noindex, nofollow` (`NO_INDEX_METADATA`), hérité par
  toutes leurs pages. Vérifié connecté sur `/dashboard` (02/11/2026) : `<meta name="robots" content="noindex, nofollow">`.

### Image de partage (Open Graph et Twitter)
- Une seule image, rendue par `lib/open-graph-image.tsx` (`ImageResponse` de `next/og`, 1200 × 630, PNG) et
  appelée par `app/opengraph-image.tsx` et `app/twitter-image.tsx`. Elle est à la racine : toutes les pages en héritent.
- Composition : fond généré avec OpenArt (villa contemporaine des collines de Vinewood au crépuscule,
  `public/images/og-background.jpg`), voile `lux-ink` à gauche, **logo complet avec son texte** (sur une carte de
  partage, le nom doit se lire), filet or et accroche `APP_TAGLINE` (« Agence immobilière · Los Santos »).
- Root layout : `metadataBase` lu dans `ENV.BETTER_AUTH_URL`, `openGraph` (`website`, `fr_FR`, `siteName`) et
  `twitter.card: summary_large_image`. Next reprend lui-même le titre de chaque page dans `og:title`.

### Fond de la page (`app/globals.css`)
- **`html` et `body` ont le fond `lux-ink`**, quel que soit le thème du système. Toutes les pages (catalogue,
  setup, back-office) sont sous `.theme-lux`, mais ce thème est posé sur le `div` de leur layout, pas sur `html` /
  `body`. Sur un Mac en thème clair, le fond de `:root` (blanc) apparaissait donc quand la page rebondissait au
  défilement (en haut ou en bas) : corrigé le 03/11/2026. Vérifié par la couleur calculée
  (`rgb(11, 9, 8)` sur `html` et `body`, thèmes clair et sombre) ; le rebond lui-même, propre au trackpad, n'a pas
  été reproduit.

## Pourquoi

- **Robots + `noindex`** : `robots.txt` ne fait que demander de ne pas explorer. Une page connue par un lien
  peut quand même apparaître dans les résultats ; `noindex` l'en empêche.
- **Pas d'URL ni de titre en dur** : les chemins de `robots.ts` et du manifest viennent de `APP_PAGES`
  (`convention-pages-routes.md`).
- **Image de fond en JPEG** : satori, le moteur de `ImageResponse`, ne lit pas le WebP.
- **Accroche différente de `APP_DESCRIPTION`** : sous le logo, « Agence immobilière Dynasty 8 » répéterait le nom.
  `APP_DESCRIPTION` sert au texte alternatif.

## Règles

- Changer le logo → régénérer toutes les icônes ci-dessus à partir de `public/logo.png` (même découpe, même fond).
- Nouvelle page connectée hors de `(private)` → lui poser `NO_INDEX_METADATA` et l'ajouter à `app/robots.ts`.
- Une page qui définit son propre `openGraph` **remplace** l'objet du layout en entier : y remettre `type`,
  `locale` et `siteName`.
- Changer l'apparence du tableau de bord → refaire les deux captures du manifest (même anonymisation) et
  mettre à jour `sizes` dans `PWA_SCREENSHOTS`.
- Vérifier l'installabilité sans DevTools : `Page.getAppManifest` et `Page.getInstallabilityErrors` (protocole
  Chrome, via Playwright) ; en local, aucune erreur (03/11/2026).
- Voir l'image : `http://localhost:3000/opengraph-image` en dev. Après une modification de
  `lib/open-graph-image.tsx`, redémarrer `pnpm dev` : la réponse reste en cache tant que la route ne change pas.
- Tester la carte telle que les réseaux l'affichent (opengraph.xyz, Facebook Sharing Debugger, LinkedIn Post
  Inspector) demande une **adresse publique** : le site déployé, ou un tunnel (`cloudflared`, `ngrok`) avec
  `BETTER_AUTH_URL` réglé sur l'adresse du tunnel.

## Où dans le code

| Fichier | Contenu |
|---|---|
| `core/pwa.ts` | `APP_DESCRIPTION`, `APP_TAGLINE`, `PWA_SHORT_NAME`, `PWA_THEME_COLOR`, `PWA_BACKGROUND_COLOR`, `PWA_ICONS`, `PWA_SCREENSHOTS` |
| `public/screenshots/` | `dashboard-wide.webp`, `dashboard-narrow.webp` |
| `app/globals.css` | fond `lux-ink` de `html` et `body` (`@layer base`) |
| `app/manifest.ts` | manifest de la PWA |
| `app/robots.ts` | règles de `robots.txt` |
| `lib/no-index-metadata.ts` | `NO_INDEX_METADATA` (fichier à part : `lib/page-metadata.ts` valide `ENV` à l'import, ce qu'un layout et son test n'ont pas à subir pour une constante) |
| `app/(private)/layout.tsx`, `app/(setup)/layout.tsx` | `generateMetadata` qui rend `NO_INDEX_METADATA` |
| `lib/open-graph-image.tsx` | rendu de la carte de partage (`OPEN_GRAPH_IMAGE`, `renderOpenGraphImage`) |
| `app/opengraph-image.tsx`, `app/twitter-image.tsx` | routes des images de partage |
| `app/layout.tsx` | `metadataBase`, `openGraph`, `twitter`, `viewport.themeColor` |

## Points ouverts

- **Certificat HTTPS de la démo (`demo-dynasty8.mdt-flashbackwl.fr`)** : le serveur présente le certificat par
  défaut de Traefik (`TRAEFIK DEFAULT CERT`, auto-signé) au lieu d'un certificat Let's Encrypt. Chrome juge alors
  l'origine non sécurisée et DevTools signale « Page isn't served from a secure origin » et « No supplied icon is at
  least 144 pixels square » (il ne télécharge pas les icônes) ; en local, aucune erreur. **Ce n'est pas un défaut du
  code** : le DNS pointe bien vers le serveur, le port 80 répond, et la V1 (`dynasty8.mdt-flashbackwl.fr`), sur le
  même serveur, a un certificat Let's Encrypt valide. Traefik ne demande simplement pas de certificat pour ce
  domaine (cause fréquente selon la doc Dokploy : le domaine ajouté avant que le DNS pointe vers le serveur).
  À faire dans Dokploy : domaine en HTTPS avec le fournisseur « Let's Encrypt » (port 3000), le supprimer et le
  recréer si besoin, sinon redémarrer Traefik (`docker restart dokploy-traefik`) ; journaux :
  `docker logs dokploy-traefik 2>&1 | grep -iE "acme|demo-dynasty8"`. Contrôle :
  `openssl s_client -connect demo-dynasty8.mdt-flashbackwl.fr:443 -servername demo-dynasty8.mdt-flashbackwl.fr`
  doit afficher `O=Let's Encrypt`. Pas encore corrigé le 03/11/2026.
- **`BETTER_AUTH_URL` en production** doit être l'URL publique HTTPS du site : `metadataBase` en tire
  l'adresse absolue de `og:image`.
- **Pas de `og:description` sur `/connexion`** : `generateTitleMetadata` y envoie `description: undefined`, ce qui
  efface celle du layout (c'était déjà le cas avant). Deux façons de corriger : donner une description à la page,
  ou faire en sorte que le helper n'envoie pas la clé quand elle est vide.
- **Poids de l'image de partage** : environ 950 Ko en PNG. C'est accepté par Facebook et X, mais WhatsApp affiche
  parfois mal les aperçus aussi lourds. Si ça pose problème, la remplacer par une image fixe
  `app/opengraph-image.jpg` composée à l'avance, d'environ 150 Ko.
- `/connexion` reste indexable (elle ne demande pas de compte) : à exclure si on ne veut pas la voir dans les résultats.
