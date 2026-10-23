# Convention des permissions Claude Code — OBLIGATOIRE

**Chaque agent doit appliquer cette règle avant d'ajouter ou de modifier une permission.**

Deux fichiers, deux usages :

| Fichier | Versionné | Contenu |
|---|---|---|
| `.claude/settings.json` | oui (partagé) | permissions portables : chemins **relatifs au repo**, domaines `WebFetch`, commandes sans chemin personnel |
| `.claude/settings.local.json` | **non** (`.gitignore`) | toute permission qui touche le dossier de l'utilisateur ou sa machine |

Règles :

1. Toute règle `allow` / `deny` / `ask` ou entrée `additionalDirectories` contenant un chemin
   du poste utilisateur va **toujours** dans `.claude/settings.local.json`, jamais dans
   `.claude/settings.json`. Sont concernés :
   - chemins absolus sous `/Users/<user>/` (y compris le chemin absolu du repo lui-même),
     `//Users/...` (syntaxe `Read`/`Edit`), `~/`, `$HOME` ;
   - dossiers temporaires `/private/tmp/`, `/tmp/`, scratchpads de session ;
   - `~/.claude/`, mémoire projet, `~/Library/`, `~/.pencil/`, extensions de l'IDE, etc.
2. Dans `.claude/settings.json`, n'écrire que des chemins relatifs au repo
   (`maquette/...`, `.claude/skills/...`).
3. `.claude/settings.local.json` doit rester listé dans le `.gitignore` du projet. Ne jamais
   le retirer ni forcer son ajout (`git add -f`).
4. En cas de doute sur une permission, la mettre dans `settings.local.json`.

## Contrôle automatique

`core/tests/settings.test.ts` échoue si `.claude/settings.json` contient une règle ou un dossier qui
porte un chemin du poste (règles 1 et 2), ou si `.claude/settings.local.json` n'est plus dans
`.gitignore` (règle 3). Pendant une session, Claude Code peut y ajouter les autorisations accordées
(« ne plus demander ») : lancer `pnpm test` avant de commiter, et déplacer dans `settings.local.json`
les règles que le test signale (c'est ainsi que `92e8a7a` a dû nettoyer le fichier après coup).
