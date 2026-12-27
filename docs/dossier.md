# Appli vegan : dossier produit

Référence complète (doc partagé) : https://claude.ai/artifact/BwKBEbsRyx3XasXPsr9mQD
Maquettes cliquables : https://claude.ai/artifact/9XCybRqSPUqq8V4D4t4pJX (page « Mascottes v2 + design B+ »), captures dans `docs/maquettes/`.

## Produit

App de cuisine 100 % vegan pour l'App Store et le Play Store. Elle réunit :
- le scan de produits (vegan ou pas), via Open Food Facts ;
- des recettes pas chères, un menu de la semaine et une liste de courses ;
- un carnet pour enregistrer ses recettes (ajout manuel, lien d'un site).

Objectif business : 10 k€+ de revenu mensuel récurrent. Abonnement annuel à prix choisi (19,99, 29,99 ou 39,99 €, mêmes fonctions) ou mensuel à 6,99 €, avec 7 jours d'essai. Prix validés par Hugo, à changer dans `src/lib/premium.ts`.
Gratuit : scans illimités, 30 recettes, 1 mélange par jour. Premium : 155 recettes, mélanges illimités, menu de la semaine et courses automatiques.
Pas encore codé : la limite de 30 recettes, le menu de la semaine et les courses automatiques. À faire avant toute vente, avec la page de confidentialité à compléter (RevenueCat reçoit les achats et un identifiant anonyme).
Achats : `src/lib/achats.ts` (RevenueCat, clé publique et identifiants des quatre abonnements), `src/lib/premium.ts` (état Premium). Simulés dans Expo Go et au navigateur, réels dans l'app installée. Les textes sont en euros : ne vendre que dans des pays en euros.

## Décisions

- V1 simple : ajout manuel de recettes et import depuis le lien d'un site (balises schema.org Recipe). Import TikTok en V1.1 (Partager, légende via oEmbed, IA). Ne jamais télécharger de vidéo.
- Catalogue maison de 155 recettes en français (prix par personne en euros, protéines, temps).
- Mascotte : Brocco (`src/components/Brocco.tsx`), images 3D générées par Hugo dans `assets/images/brocco`, humeurs happy, wave, joy, wow, worried, chef.

## Stack

| Brique | Choix |
| --- | --- |
| App | Expo SDK 58, TypeScript, Expo Router (routes dans `src/app/`) |
| Style | Nunito 600 à 900, titres en 900, thème dans `src/theme/theme.ts` |
| Animations | Reanimated (ressorts communs dans `theme.ts`, `Appear`, `PressableScale`, `Confetti`), vibrations dans `src/lib/haptics.ts` |
| Icônes | lucide-react-native |
| Scan | expo-camera + API Open Food Facts (attribution ODbL) |
| Hors ligne | Téléphone d'abord (`src/lib/store.ts`) : l'app s'ouvre sans compte ni réseau, puis se synchronise avec Supabase quand la session existe |
| Backend | Supabase (Postgres, Auth Apple/Google/e-mail, Storage, Edge Functions) |
| Abonnements | RevenueCat |
| Habitudes | `src/lib/habits.ts` : série (un jour manqué pardonné), défi du jour (`quiz.ts`), badges (`badges.ts`), rappel local facultatif (`reminders.ts`) |
| Analytics | PostHog |
| Publication | EAS Build et EAS Submit |

## Modèle de données

| Table | Champs principaux |
| --- | --- |
| profiles | id, prénom, régime, allergies[], budget par repas, taille du foyer, premium |
| recipes | id, titre, photo, temps, portions, prix par portion, protéines, tags[], source (catalogue, web, tiktok, manuel), url source, créateur, owner_id (vide pour le catalogue) |
| recipe_ingredients | recipe_id, ordre, quantité, unité, nom, rayon, vegan_ok |
| recipe_steps | recipe_id, ordre, texte, minuteur (secondes) |
| saved_recipes | user_id, recipe_id, dossier, date |
| meal_plans | user_id, semaine, jour, recipe_id, portions |
| shopping_items | user_id, semaine, nom, quantité, rayon, coché, recipe_ids[] |
| scans | user_id, code EAN, nom du produit, verdict, date |
| imports | user_id, url, statut, erreur, recipe_id, date |

## Feuille de route

1. Socle et design system (fait).
2. Supabase, comptes et migrations (fait : `supabase/migrations`, entrée sans compte (connexion anonyme), e-mail facultatif pour la newsletter, profil. Mise en route : `docs/supabase.md`).
3. Recettes, menu de la semaine, courses. Fait : liste de courses manuelle, rangée par rayon et gardée sur le téléphone (`src/lib/courses.ts`). Fait aussi : 155 recettes de départ (`src/data/catalogue.ts`, prix calculés d'après des relevés en supermarché, voir `docs/prix.md`, protéines estimées), carnet, fiche avec portions, mode cuisine avec minuteurs (`src/lib/cooking.ts`), idées du jour à balayer, envoi des ingrédients vers les courses avec quantités additionnées. Tout est gardé sur le téléphone. Menu de la semaine fait (`src/lib/semaine.ts`, écran `/semaine`), notification de fin de minuteur faite (`src/lib/timerAlerts.ts`). À faire : synchronisation avec les tables Supabase.
4. Scan vegan (fait : caméra, analyse Open Food Facts dans `src/lib/openFoodFacts.ts`, fiche produit, historique, 10 scans par jour).
5. Carnet : ajout manuel fait (`src/app/recette/nouvelle.tsx`, ingrédients animaux repérés par `src/lib/veganCheck.ts`). Import par lien d'un site fait (`src/lib/importRecipe.ts`, bloc schema.org de la page ; pas les vidéos).
6. Onboarding, paywall, publication.
