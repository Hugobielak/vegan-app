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

Ou, sans CLI : ouvre **SQL Editor** et exécute `supabase/migrations/20261219000000_init.sql`.

## 3. Connexion par code e-mail

L'app se connecte avec un code à 6 chiffres envoyé par e-mail (pas de mot de passe, pas de lien à ouvrir).

1. **Authentication > Email Templates > Magic Link** : remplace le contenu par un texte qui affiche `{{ .Token }}`, par exemple :
   `<h2>Ton code Brocco</h2><p>Saisis ce code dans l'app : <strong>{{ .Token }}</strong></p>`
2. **Authentication > Providers > Email** : activé, longueur du code 6.
3. Le service e-mail intégré est limité (quelques e-mails par heure). Avant la bêta, brancher un SMTP (Resend, Brevo…) dans **Authentication > SMTP Settings**.

## 4. Plus tard

- Sign in with Apple (obligatoire sur l'App Store dès qu'on propose Google) et Google : `expo-apple-authentication` + `signInWithIdToken`.
- Régénérer les types : `npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts`.
- `profiles.premium` n'est modifiable que par le rôle service (webhook RevenueCat, étape 6).

## Ce que contient le schéma

Tables du dossier produit, RLS sur toutes : le catalogue (`owner_id` vide) est lisible par tous, le reste n'est visible que par son propriétaire. Un profil est créé automatiquement à l'inscription. La fonction `quota_status()` renvoie les scans du jour et les imports du mois (heure de Paris) pour appliquer les limites de l'offre gratuite.
