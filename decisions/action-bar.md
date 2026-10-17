# Action bar (actions à choix multiples)

**Statut** : installée, pas encore utilisée dans une page
**Date** : 2026-10-17
**Commit** : `9eb9f46`

## Décision

Pour toute **action sur une sélection multiple** (cases cochées dans une liste, un tableau, une grille
de cartes), on utilise le composant **ActionBar de Dice UI**, installé avec :

```bash
pnpm dlx shadcn@latest add "@diceui/action-bar"
```

C'est une barre flottante en bas de l'écran : elle apparaît dès qu'il y a une sélection et porte le
compteur et les actions groupées (supprimer, bloquer, exporter…).

## Ce que l'installation a ajouté

- `components/ui/action-bar.tsx` : `ActionBar`, `ActionBarSelection`, `ActionBarGroup`,
  `ActionBarItem`, `ActionBarClose`, `ActionBarSeparator`.
- `components/ui/direction.tsx` : ré-export de `DirectionProvider` / `useDirection` de Base UI
  (utilisé par l'ActionBar pour le sens de lecture).
- `@base-ui/utils` ^0.5.0 dans `package.json` (jusqu'ici dépendance indirecte de `@base-ui/react`).
- Le registre `@diceui` dans `components.json` : les futurs `shadcn add "@diceui/…"` fonctionnent.
- `components/ui/button.tsx` n'a pas été modifié.

## Adaptations faites au composant généré

Le code du registre ne passait pas `pnpm typecheck` ni `pnpm lint` tel quel :

- Les 4 handlers du bouton (`onClick`, `onFocus`, `onKeyDown`, `onMouseDown`) sont typés
  `BaseUIEvent<React.…Event<HTMLButtonElement>>` (import de `@base-ui/react/types`) : le `Button`
  de Base UI attend ce type, pas l'événement React brut.
- Deux règles React Compiler désactivées localement, avec un commentaire : `set-state-in-effect`
  (le portail ne peut cibler `document.body` qu'après le montage) et `refs` (sur le bloc `useRender`
  de `ActionBarGroup`).
- Fichier passé dans Prettier (sans point-virgule, comme le reste de `components/ui/`).

Si on réinstalle ou met à jour le composant avec `--overwrite`, **ces adaptations sont à refaire**.

## Comment l'utiliser

```tsx
<ActionBar open={selected.length > 0} onOpenChange={(open) => !open && clearSelection()}>
  <ActionBarSelection>
    {selected.length} sélectionné(s)
    <ActionBarSeparator />
    <ActionBarClose aria-label="Désélectionner">
      <XIcon />
    </ActionBarClose>
  </ActionBarSelection>
  <ActionBarGroup>
    <ActionBarItem onSelect={onBlock}>Bloquer</ActionBarItem>
  </ActionBarGroup>
</ActionBar>
```

- **Contrôlé par `open`** : c'est la page qui décide (typiquement `selection.length > 0`).
- **Un clic sur un item ferme la barre** par défaut. Pour la garder ouverte (action asynchrone,
  confirmation), appeler `event.preventDefault()` dans `onSelect`.
- Rendue dans un portail sur `document.body`, `position: fixed`, `role="toolbar"`. Navigation au
  clavier (flèches, Début / Fin) et fermeture par Échap.
- `ActionBarItem` est un `Button` `variant="secondary"` `size="sm"` par défaut.

## Règles

- **Règle BO « un seul bouton or plein par page »** : ne pas passer d'item en bouton or plein ; les
  items restent `secondary` / `destructive`.
- **La barre n'est qu'un affichage.** Chaque action groupée doit être revérifiée côté serveur
  (`requirePermission`) pour **chaque** élément sélectionné, comme toute action (voir
  [rbac.md](rbac.md)). Masquer l'item si l'utilisateur n'a pas la permission est un plus, pas une
  protection.
- Une action destructive groupée passe par une modal de confirmation (via `onSelect` +
  `preventDefault`).
- Après l'action, vider la sélection et notifier le résultat avec un toast (voir [toast.md](toast.md)).
- Composant partagé : il reste dans `components/ui/`, on ne le duplique pas dans une page.

## Points ouverts

- Pages qui l'utiliseront en premier : à lister dès qu'une page avec sélection multiple est
  implémentée (Comptes, Biens, Clients, Locations - Ventes sont candidates, rien d'acté).
- Aucune décision de design de la barre dans `maquette/decisions/` : le rendu actuel suit les tokens
  shadcn (`bg-card`, `border`), à habiller aux couleurs lux / BO quand le thème BO sera défini.
