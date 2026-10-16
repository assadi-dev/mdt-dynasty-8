# features/

Logique métier de Dynasty 8, côté serveur uniquement : une feature = un dossier
(`accounts/`, `employees/`, `sale-locations/`…).

Structure, nommage, règles d'import et carte des features :
[`.claude/rules/convention-code-metier.md`](../.claude/rules/convention-code-metier.md).

L'app n'importe que `@/features/<feature>/services`.
