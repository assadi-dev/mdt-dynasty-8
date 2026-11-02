# Identité du site : favicon, PWA, indexation et image de partage

**Statut** : en place, fusionné dans `dev` (PR #22)
**Date** : 2026-11-02
**Code** : `app/favicon.ico`, `app/icon.png`, `app/apple-icon.png`, `public/icons/`, `app/manifest.ts`,
`app/robots.ts`, `app/opengraph-image.tsx`, `app/twitter-image.tsx`, `lib/open-graph-image.tsx`, `core/pwa.ts`,
`lib/page-metadata.ts` (`NO_INDEX_METADATA`), `app/layout.tsx`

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
| `public/icons/icon-192.png`, `icon-512.png` | 192, 512 px | icônes de la PWA (`purpose: any`) |
| `public/icons/icon-maskable-512.png` | 512 px | icône Android (`maskable`) : logo à 70 % de la largeur, pour rester dans la zone sûre |

### Manifest PWA (`app/manifest.ts`)
- Servi à `/manifest.webmanifest` ; Next ajoute la balise `<link rel="manifest">`.
- Nom `ENV.APP_NAME`, nom court « Dynasty 8 », `lang: fr`, `display: standalone`.
- **L'app installée s'ouvre sur le tableau de bord** (`APP_PAGES.dashboard.path`) : c'est l'outil des
  employés ; sans session, le proxy renvoie vers la connexion.
- Couleurs, description et chemins des icônes dans `core/pwa.ts`. La même couleur sert au `viewport`
  (`themeColor`) du root layout, pour la barre du navigateur.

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
- Voir l'image : `http://localhost:3000/opengraph-image` en dev. Après une modification de
  `lib/open-graph-image.tsx`, redémarrer `pnpm dev` : la réponse reste en cache tant que la route ne change pas.
- Tester la carte telle que les réseaux l'affichent (opengraph.xyz, Facebook Sharing Debugger, LinkedIn Post
  Inspector) demande une **adresse publique** : le site déployé, ou un tunnel (`cloudflared`, `ngrok`) avec
  `BETTER_AUTH_URL` réglé sur l'adresse du tunnel.

## Où dans le code

| Fichier | Contenu |
|---|---|
| `core/pwa.ts` | `APP_DESCRIPTION`, `APP_TAGLINE`, `PWA_SHORT_NAME`, `PWA_THEME_COLOR`, `PWA_BACKGROUND_COLOR`, `PWA_ICONS` |
| `app/manifest.ts` | manifest de la PWA |
| `app/robots.ts` | règles de `robots.txt` |
| `lib/page-metadata.ts` | `NO_INDEX_METADATA` |
| `app/(private)/layout.tsx`, `app/(setup)/layout.tsx` | `generateMetadata` qui rend `NO_INDEX_METADATA` |
| `lib/open-graph-image.tsx` | rendu de la carte de partage (`OPEN_GRAPH_IMAGE`, `renderOpenGraphImage`) |
| `app/opengraph-image.tsx`, `app/twitter-image.tsx` | routes des images de partage |
| `app/layout.tsx` | `metadataBase`, `openGraph`, `twitter`, `viewport.themeColor` |

## Points ouverts

- **`BETTER_AUTH_URL` en production** doit être l'URL publique HTTPS du site : `metadataBase` en tire
  l'adresse absolue de `og:image`.
- **Pas de `og:description` sur `/connexion`** : `generateTitleMetadata` y envoie `description: undefined`, ce qui
  efface celle du layout (c'était déjà le cas avant). Deux façons de corriger : donner une description à la page,
  ou faire en sorte que le helper n'envoie pas la clé quand elle est vide.
- **Poids de l'image de partage** : environ 950 Ko en PNG. C'est accepté par Facebook et X, mais WhatsApp affiche
  parfois mal les aperçus aussi lourds. Si ça pose problème, la remplacer par une image fixe
  `app/opengraph-image.jpg` composée à l'avance, d'environ 150 Ko.
- `/connexion` reste indexable (elle ne demande pas de compte) : à exclure si on ne veut pas la voir dans les résultats.
