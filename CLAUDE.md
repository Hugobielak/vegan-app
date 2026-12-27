# CLAUDE.md

Lire d'abord `AGENTS.md` (règles Expo) et `docs/dossier.md` (produit, stack, données).

## Règles du projet

- Langue de l'interface : français. Typographie : espace insécable avant « ? ! : », apostrophe typographique ’ dans le JSX.
- Style « Potager de nuit » (sombre, sans blanc) : uniquement les couleurs, polices, rayons et ombres de `src/theme/theme.ts`. Pas de couleur en dur ailleurs, sauf dans `Brocco.tsx`.
- Composants de base dans `src/components/ui` (AppText, Card, Chip, Button, IconButton, Screen). Les réutiliser avant d'en créer.
- Les écrans doivent ressembler aux captures de `docs/maquettes/`.
- Chaque écran défilant utilise `Screen`, qui laisse la place à la barre d'onglets.
- Avant de finir une tâche : `npx tsc --noEmit` et `npx eslint src`.
- Installer une dépendance avec `npx expo install`, pour garder des versions compatibles avec le SDK.
