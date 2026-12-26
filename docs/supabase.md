# Supabase : mise en route

## 1. Créer le projet (5 min)

1. Sur https://supabase.com, crée un projet (région **Europe (Paris ou Francfort)**).
2. Dans **Project Settings > API**, copie l'URL du projet et la clé **publishable**.
3. Les valeurs publiques du projet sont dans `.env` (versionné). Pour un autre projet en local, créer `.env.local`.

## 2. Appliquer le schéma

Avec la CLI Supabase :

```bash
npx supabase login
npx supabase link --project-ref <id-du-projet>
npx supabase db push
```

Ou, sans CLI : ouvre **SQL Editor** et exécute, dans l'ordre, chaque fichier de `supabase/migrations/`.

## 3. Entrée sans compte

**Coupé dans le code depuis le 24 décembre 2026** (`ONLINE_BACKUP` dans `src/lib/supabase.ts`) : l'app n'envoie rien à Supabase, comme l'annonce la politique de confidentialité. Ne le rouvrir qu'avec la sauvegarde en ligne, après avoir mis à jour la politique et les déclarations des stores. La suite décrit le fonctionnement prévu.

Pas d'écran de connexion : au premier lancement, l'app crée un compte invité (connexion anonyme Supabase). Le profil, les scans et le carnet sont liés à ce compte, sur ce téléphone.

1. (Désactivé au 24 décembre 2026 : l'app marche sans, mais rien n'est sauvegardé en ligne.) **Authentication > Sign In / Providers** : activer **Allow anonymous sign-ins**.
2. L'e-mail est facultatif : il sera proposé après le quiz d'accueil (« reçois ton plan par e-mail »), avec consentement newsletter (`profiles.newsletter_email`, `newsletter_consent`, `newsletter_consent_at`).
3. Plus tard, « Continuer avec Apple / Google » rattachera le compte invité (`linkIdentity`) pour le retrouver sur un autre appareil.

## 4. Plus tard

- Sign in with Apple (obligatoire sur l'App Store dès qu'on propose Google) et Google, pour sauvegarder le compte invité.
- Les comptes invités inactifs s'accumulent : prévoir un nettoyage (Supabase le documente) avant le lancement.
- Régénérer les types : `npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts`.
- `profiles.premium` n'est modifiable que par le rôle service (webhook RevenueCat, étape 6).

## Ce que contient le schéma

Tables du dossier produit, RLS sur toutes : le catalogue (`owner_id` vide) est lisible par tous, le reste n'est visible que par son propriétaire. Un profil est créé automatiquement à l'inscription. La limite de 10 scans par jour est aussi appliquée par la base (trigger `scans_quota`). La fonction `quota_status()` renvoie les scans du jour et les imports du mois (heure de Paris) pour appliquer les limites de l'offre gratuite.
