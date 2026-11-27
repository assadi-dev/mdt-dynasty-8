# Recadrage d'une photo (décorateurs en 3:4, « Mon profil » en 1:1)

Brique partagée · 31/10/2026 · `hooks/use-photo-cropper.ts`, `components/shared/PhotoCropper/`,
`lib/upload-picture.ts`, `constants/photo-cropper.ts`

## Décision

- **Bibliothèque** : [`react-advanced-cropper`](https://advanced-cropper.github.io/react-advanced-cropper/) 0.20
  (demandé le 31/10/2026), à la place de `@uppy/image-editor` que la maquette des employés citait : Uppy sert à
  l'envoi **par lot** des photos d'un bien (`PhotoUploader`), pas à une photo unique. `@uppy/image-editor` n'est
  utilisé nulle part.
- **Réutilisable** : la logique est dans un hook, l'affichage dans un composant, sans rien de propre aux
  décorateurs. La page Employés et « Mon profil » n'ont qu'à les brancher (pas encore fait).
  - `usePhotoCropper({ aspectRatio?, accept?, maxSize? })` : `select(file)` (contrôle le format et la taille :
    ceux de la route d'envoi, `UPLOAD_MIME_TYPES` / `UPLOAD_MAX_SIZE`), `clear`, `rotate`, `zoomIn`, `zoomOut`,
    `reset`, `crop()` → un `File` JPEG de 1200 × 1600 au plus (fond blanc sous une image transparente), `source`,
    `error`. Les adresses `blob:` sont libérées au changement de photo et à la fermeture.
  - `PhotoCropperField` : la **zone de dépôt des photos d'un bien** (`PhotoDropzone` de `PhotoUploader`, éditeur de
    bien), réutilisée telle quelle avec l'habillage `BO_PHOTOS` au contour **pointillé** (`BO_PHOTO_DROPZONE`,
    `components/shared/Inputs/bo-field.ts`) : un clic ou Entrée ouvre le sélecteur de fichiers (filtré sur les formats
    de l'envoi), on y glisse une image, on y **colle** (Ctrl / ⌘ + V **quand la zone a le focus**, comme dans
    l'éditeur de bien). Uppy n'est que la porte d'entrée (`usePhotoDrop`) : le premier fichier d'un lot part à
    `select`, qui juge le format et la taille et écrit le refus sous la zone (une seule source des messages) ; une
    zone `disabled` ne prend rien, même déposé dessus. Puis le recadrage — canevas noir, cadre **3:4** à poignées d'angle, outils (pivoter, zoom +/−, réinitialiser),
    pastille « Portrait 3:4 », nom du fichier, « Retirer la photo » (l'aperçu à côté du cadre a été retiré le 31/10/2026). `placeholder`
    : ce qu'il affiche tant qu'aucune photo n'est choisie (initiales, photo actuelle) ; `disabled` : lecture seule.
  - `uploadPictureApi(file, prefix)` (`lib/upload-picture.ts`) : envoie le fichier à `POST /api/v1/upload/pictures`
    dans le dossier `prefix` (une valeur de `S3_STORAGE_PREFIXES`, `decoratorPictures` pour un décorateur : la clé
    est `photos/decorators/{ms}.jpg`) et rend l'id du média, celui que l'entité attend dans `photoId`. Lève avec la raison du
    refus (4xx) ou du stockage.
- **« Annuler » et « Recentrer » de la trame** sont une seule action, **« Réinitialiser le recadrage »** : la
  bibliothèque n'a pas d'historique, `reset()` remet rotation, zoom et position au départ.
- Le cadre garde son format : seules les poignées d'angle sont proposées. La grille des tiers n'apparaît que pendant
  un déplacement (comportement de la bibliothèque).

## Pour brancher une autre page

1. `const photo = usePhotoCropper()` dans le hook du formulaire ; `<PhotoCropperField controller={photo} … />`.
2. À l'envoi : `const file = await photo.crop()` (`null` si le recadrage a échoué : le message est déjà sous le
   champ), puis `uploadPictureApi(file, S3_STORAGE_PREFIXES.<dossier>)` — un dossier par propriétaire, déjà dans
   `core/storage.ts` : `decoratorPictures`, `propertyPictures`, `employeesPictures` (`photos/employees/{ms}.jpg`, pour
   Employés et « Mon profil ») — et la route de la photo de l'entité (`photoId`).
3. Dans les tests, simuler `react-advanced-cropper` et sa feuille de style (jsdom n'a ni canevas ni mesure
   d'élément) : voir `components/shared/PhotoCropper/tests/photo-cropper-field.test.tsx`.

## Pièges rencontrés

- Le sélecteur de fichiers du système ne filtre les formats que si Uppy a des restrictions de types : `usePhotoDrop`
  les pose (`allowedFileTypes`), puis passe quand même à `select` un fichier qu'Uppy refuse, pour garder nos messages.
- Dans les tests, le passage par Uppy est **asynchrone** et lent au premier appel quand toute la suite tourne : attendre
  le recadrage (ou l'alerte) avec un délai large.

- Le recadrage veut une **hauteur explicite** sur son élément (`h-[260px] sm:h-[300px]` sur `Cropper`) : avec
  `h-full` dans un parent de hauteur fixe, sa zone interne s'étire à la hauteur de la photo et le canevas reste
  vide.
- `react-hooks/refs` : lire `controller.cropperRef` pendant le rendu rend l'objet entier suspect pour la règle.
  Le composant destructure le contrôleur en tête (`const { cropperRef, … } = controller`).
- En capture headless (Chrome, temps virtuel), la transition de 0,5 s de la bibliothèque ne s'avance pas : le
  canevas reste invisible sur une capture, pas dans un navigateur.

## Cadre carré 1:1 (02/11/2026)

- **Le ratio est un réglage du hook** : `usePhotoCropper({ aspectRatio })`, 3:4 par défaut (`PHOTO_ASPECT_RATIO`,
  décorateurs), **1:1** avec `SQUARE_ASPECT_RATIO` pour la photo de profil d'un employé (« Mon profil », dossier
  `photos/employees`). Le cadre du recadrage et la pastille suivent (`PHOTO_CROPPER.ratio` « Portrait 3:4 » ou
  `ratioSquare` « Carré 1:1 »). La photo recadrée reste un JPEG de 1200 × 1600 au plus : 1200 × 1200 en carré.
- Branchement : `decisions/profil.md` (fenêtre « Changer ma photo »).
