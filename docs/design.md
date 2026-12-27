# Direction visuelle : le studio de Brocco

Hugo veut une très haute valeur perçue, douce, et rien qui ressemble à un modèle tout fait.

## Potager de nuit (choix de Hugo, 25 décembre)

- Toute l'app est vert forêt (`bg`, `surface`), le texte est crème (`ink`), l'action principale est citron vert (`strong`, texte `onStrong`). Jamais de blanc pur, jamais de fond crème.
- `green`, `roseInk`, `butterInk` et `lavInk` sont des couleurs de texte claires. Pour un aplat sous un texte crème : `greenBg`, `roseBg`, `lavBg`.
- Les décors du verdict et les médailles d'argile sont assombris par `scripts/3d/nuit.py` à partir des rendus clairs ; le mélangeur est rendu directement dans ces couleurs (`bol.py`).
- L'accueil de premier lancement et le paywall gardent leurs propres couleurs.

## Simple avant tout (demande de Hugo, 25 décembre)

- Un écran répond à une seule question. Ce qui sert rarement est à un toucher, pas à l'écran : `Fold` pour un détail (liste d'ingrédients d'un produit), `Segmented` pour deux parties qui ne se lisent pas ensemble (ingrédients ou préparation), `Sheet` pour un geste court (défi du jour, photo).
- L'accueil est « L'assiette », choisie par Hugo le 26/12 : une table de sept plats au plus qu'on fait tourner du doigt (`PlateTable.tsx`), sans mascotte ni décor 3D. Une vraie table, éclairée d'en haut à gauche : la pierre et la lumière de fenêtre (`table.webp`) sont posées sur la couleur de la nappe (`cloths`), l'ombre d'un feuillage bouge à peine, l'assiette (86 % de la largeur) a une ombre et un reflet qui ne tournent pas avec elle et se soulève sous le doigt, trois vrais ingrédients sortent de dessous quand elle arrive, un plat chaud fume. Un seul aplat citron vert : le rectangle du scanner, toujours visible sans défiler. Dessous, « Mélanger » et le défi du jour en deux tuiles (`HomeTile.tsx`), puis les derniers produits. Le titre du plat est à gauche et toujours entier.
- Les assiettes sont détourées dans la photo entière de leur recette (`scripts/assiettes/detourer.py`), et rangées avec leur nappe et leurs ingrédients dans `src/data/assiettes.ts`. N'ajouter qu'une assiette ronde, vue de dessus, entière et nette. Demande de Hugo (27/12) : sur la table, seulement des plats propres vus du dessus. Un plat sans assiette détourée n'y est donc pas; si le temps voulu en écarte trop, les assiettes les plus rapides complètent, jamais une photo prise de côté. Le plat en train de cuire, ou prévu ce soir, est servi en premier s'il a son assiette ; sinon il a sa ligne avec sa photo sous le scanner. L'assiette et la photo de la recette montrent le même plat. Lumière, ombres et ingrédients : `scripts/assiettes/table.py` et `ingredients.py`, à partir de vraies photos.
- Centrage : le bord de l'assiette est au milieu de l'image, et le creux au milieu du bord, sinon elle semble boiter en tournant. Un bol photographié un peu de biais se corrige dans `CREUX` (`detourer.py`). Images de 1200 px, tirées de photos de 3600 px.
- Ouverture : l'écran de lancement reste jusqu'à ce que la première assiette soit affichée (`src/lib/ouverture.ts`, 1,5 s au plus), puis la table arrive. Les autres assiettes se chargent avec elle, avant qu'on tourne.
- Une photo de recette ne montre rien qui ressemble à de la viande hachée, du fromage râpé ou de l'œuf, même si la recette est vegan. La regarder en grand avant de l'ajouter. Seule exception : le haché de soja, quand le titre le dit.
- Les réglages ont leur page (`/reglages`). Le profil montre seulement les progrès.
- Une grille n'a pas d'ombre : la photo suffit, et le défilement reste fluide.
- Simplifier ne veut pas dire retirer : une fonction déplacée doit rester à deux touchers au plus de son onglet.
- Petites animations, seulement en réponse à un geste : la barre verte glisse entre les onglets, le détail se déroule, le défi se coche.

## Règles

1. Un seul moment fort par écran : un décor 3D (`Scene`), une grande photo ou un objet 3D (`Object3D`, `Medal`). Le reste est calme.
2. Un seul titre `display` par écran, aligné à gauche. Sur un décor (accueil, mélangeur), c'est un `Headline` : une amorce fine, puis le mot fort. Les titres de section font 17 à 21 px.
3. Le contenu est posé sur le fond et séparé par des filets (`colors.hairline`) et du vide (24 à 30 px). Une carte (`surface`) ne sert que pour ce qui se touche.
4. Interdit : l'icône fine dans un carré de couleur, la rangée de tuiles, la pastille de couleur pour une simple information. Une information s'écrit en texte.
5. Les vraies photos sont grandes. Un texte posé sur une photo passe par `PhotoShade`, sans panneau.
6. Une petite fenêtre est toujours un `Sheet`. Jamais d'`Alert` ni de bandeau qui rebondit. Deux fenêtres ne sont jamais ouvertes ensemble : la suivante attend son tour (`whenClear`), sinon l'iPhone ne l'affiche pas.
7. Mouvement : 220 à 420 ms, sortie douce, sans rebond. Le rebond est réservé au sceau du verdict et au toucher.
8. Ombre `lift` pour la seule action principale d'un écran, `shadow` pour les boutons et les champs.

Les décors et les objets sont calculés avec Blender, dans la même lumière que Brocco. Les scripts sont dans `scripts/3d`.

## Le mélangeur (`/melange`)

- Les aliments de `Food3D.tsx` n'ont pas de visage (demande de Hugo) : seul Brocco a des yeux. Pour en changer un, remplacer `assets/images/aliments/nom.webp` (carré, fond transparent) et relancer `post_aliments.py`. Leur `tint`, qui colore la soupe, est la seule couleur écrite hors du thème avec celles de `Brocco.tsx`.
- Un nouvel aliment : le modéliser dans `scripts/3d/aliment.py`, lancer `post_aliments.py`, l'ajouter à `LIST` et à un rayon de `FAMILIES` dans `Food3D.tsx`. Il doit mener à au moins trois recettes du catalogue.
- La marmite ne bouge jamais. Le décor, le bord avant, le liquide et la cuillère sortent de la même caméra (`bol.py`, puis `post_bol.py`) et se superposent au pixel près ; leurs places sont dans `components/melange/stage.ts`.
- Le liquide (`Broth.tsx`) : une couleur de fond, un bras de couleur par aliment, puis le relief 3D. Tout suit une seule horloge, qui s'arrête quand l'écran est caché.
- Brocco (`Cook.tsx`) est derrière la marmite et remue lui-même : une planche d'images tirée de la vidéo « marmite » (`scripts/brocco/touilleur.py`, qui retire sa marmite et sa petite cuillère et mesure son poing), puis la cuillère 3D tenue par ce poing, puis le poing par-dessus. Pendant le choix, il est au repos (son animation habituelle) et la cuillère est posée contre le bord ; il ne l'attrape et ne remue que quand on appuie sur « Mélanger » (demande de Hugo). Il se tasse pendant le vol d'un aliment et se dresse au plongeon. Sa taille (`stage.cook`) le garde sous le titre : vérifier avec une encoche de 59 points, que le navigateur n'a pas.
- Le déroulé du mélange (`MIX`) est aussi dans `stage.ts`. La cuillère vient de `cuillere.py`, les dés et les gouttes de `de.py`.
- Proportions : `post_aliments.py` met tous les aliments à la même surface et écrit leurs tailles dans `foodSizes.ts`. S'en servir (`sizeOf`) pour les poser ou les plonger, jamais une marge fixe.
- Fluidité : le relief tient en deux bandes d'images (`Relief.tsx`), les recettes sont préparées avant la fin du mélange, et `foodsOf` garde ses résultats en mémoire. Ne pas ajouter une vue animée par image.

## Brocco animé

- Une animation par humeur, 24 images par seconde, dans `assets/images/brocco/anim-*.webp`. `Brocco.tsx` choisit la bonne et ne la joue que si l'écran est visible.
- Toutes viennent de vidéos (`scripts/brocco/clip.py`).
- Nouveau scan : Brocco attend sous sa cloche pendant la lecture, puis la soulève (`src/components/Serve.tsx`). Le produit sort de l’assiette, le sceau tombe, la fiche prend le relais. Un toucher passe la scène.
- Toucher Brocco déclenche le saut de joie.

## Médailles

- Une médaille gagnée n'ouvre jamais de fenêtre toute seule. Un point vert l'annonce sur le bouton de profil, elle attend dans le profil, et c'est la personne qui l'ouvre.
- Quand on l'ouvre, c'est la médaille touchée qui apparaît, côté argile ; elle attend que la fenêtre soit posée, puis fait un seul demi-tour vers l'or (`SpinMedal reveal`). Les autres suivent une par une. Le texte est là dès le début.
- Une fenêtre ouverte met en pause tout ce qui bouge derrière elle (`ScreenMotion`, `holdMotion`).
- Un bouton plein est toujours un `Button`. Sur un fond clair (`strong`, `white`, `laser`), le texte est en `onStrong` : la couleur par défaut y est invisible.
- Une erreur imprévue affiche « Petit souci » (`ErrorBoundary` de `_layout.tsx`), jamais un écran vide.
- Médailles rendues en 960 px (`scripts/3d/medal.py NOM 960 48`, puis `post.py`).

## Photos des recettes

- 1170 px de large, format 4:5, refaites depuis les originales par `scripts/photos.py` (liste dans `scripts/photos.json`). Avant d'ajouter une photo, la regarder en grand : ni viande, ni poisson, ni fromage, nette, lumineuse.

## Le mode cuisine (`/cuisine/[id]`)

- La marmite (`components/recettes/Marmite.tsx`) garde ce qui a été ajouté depuis la première étape. Elle sert aussi de minuteur, et on peut la remuer au doigt.
- À la dernière étape, la cuillère plonge. « C’est prêt ! » lance le final de 3 secondes : le tourbillon avale tout, puis la photo du plat en sort. Toucher l'écran le passe, et il n'est pas joué si les animations sont réduites dans les réglages du téléphone.
- Le liquide est celui du mélangeur (`assets/images/melange`). La marmite seule vient de `scripts/3d/marmite_cuisine.py`, avec la même caméra : changer l'une oblige à refaire l'autre.
- Mode cuisine : le minuteur est une barre à part, sous la marmite (`StepTimer`). Épices et liquides d’une étape s’animent avec la salière ou la burette 3D (`Season`, couleurs dans `src/lib/seasonings.ts`). Toucher la marmite rejoue la pincée.

## Police des titres

Tout est en Nunito, les titres en 900 (`fonts.black`). Caprasimo a été essayée puis retirée à la demande de Hugo ; elle ne sert plus qu'aux captures des stores.
`AppText` règle seul l'espacement des gros titres et la place que l'iPhone demande autour (`display`, `title`, `h2` à partir de 23 points).

## L'accueil et le paywall (`/bienvenue`, `/premium`)

- De vraies photos sur des aplats de couleur, en HTML animé (`src/components/accueil`), dans une vue web (`'use dom'`) pour marcher dans Expo Go. `scenes.js` : un écran par `S.nom`. `moteur.js` : une seule horloge et les animations. `Parcours.tsx` : le côté natif (achat, vibrations, barre d'état, issue de secours).
- Le prénom (`S.brocco`) : un badge posé sur la tête de Brocco, le titre répond « Enchanté » une fois le prénom écrit. Le badge est toujours au-dessus de la place du clavier : quand on écrit, seul le bouton monte (`clavier`). Ne rien faire bouger d’autre, iOS décale la page dès que le champ est caché. 16 lettres au plus, comme dans les réglages.
- Le tri (`S.tri`) : le mur (`mur()`) est fait de carrés entiers, tirés des `vignettes` (204 px, carrées), jamais des grandes photos. Aucun carré n’est coupé par un bord, l’encoche ou le chiffre, qui a sa fenêtre vide au milieu ; ceux qui partent s’effacent sur place. Les cinq dîners retenus s’affichent entiers, sans se couvrir, puis les mêmes photos deviennent les cartes de la semaine.
- Les six plats à aimer ou non (`ENVIES`) sont toujours les plus belles photos de l’accueil, choisies une à une ; le régime seul peut en remplacer une, le temps ne compte pas.
- Netteté : viser les pixels d’un iPhone Pro Max (440 pt × 3). Photos les plus montrées 1290 px, les autres 1080 (900 quand l’originale n’est pas retrouvée ; `scripts/3d/accueil/photos.py`), assiettes et burger 1160 px (`objets.py`), rendus 3D (`rendus.py`). Ne pas y ranger d’image plus petite.
- La fin (`S.fin`) : « À table, prénom ! », Brocco derrière la photo du dîner du soir, une vraie recette de l'app. Garder l'espace entre sa tête et le prénom.
- Ordre (`demarre`) : ouverture, prénom, habitudes, combien et temps, régime, scan, prix d'un repas, comparaison, envies, tri, semaine, un an, essai, prix, fin. Depuis l'app, `/premium` n'ouvre que l'essai et le prix.
- Les assiettes rondes viennent d'Unsplash, détourées par `scripts/3d/accueil/assiettes.py` : elles illustrent, elles ne sont pas toutes des recettes de l'app. Jamais de viande, d'œuf ni de fromage visible.
- Seulement des plats entiers, bien détourés et appétissants (`SERVICE`, `ASSIETTES`, `VITRINE`) ; les plus belles photos passent devant (`BEAUX`). Jamais d'yeux sur un aliment.
- Rien n'utilise `setTimeout` : passer par `apres` et `chaque`, qui s'arrêtent quand on change d'écran.
- Les tailles suivent l'écran (`cqw`, `cqh`) : vérifier en 390 × 844, 360 × 640 et 320 × 568.
- Les gains en euros (`gainEuros`) et « Rentabilisé en X dîners » restent prudents : 3 dîners par semaine, une seule personne, curseur à 5 € au départ. Un chiffre énorme ne paraît pas crédible, même s'il est juste.
- Les réponses règlent l'app : prénom, personnes et budget dans le profil, temps, régime et plats aimés dans `src/lib/gouts.ts`. Ne jamais poser une question dont la réponse ne sert à rien.
- Les chiffres viennent des réponses et des prix de nos recettes ; le CO₂ vient de Scarborough et al., Nature Food, 2023. Pas de note, d'avis ni de promesse de santé inventés.
- Paywall : ce que Premium ouvre en trois images, la vraie date du premier paiement, le renouvellement écrit noir sur blanc ; trois prix par an en marches où Brocco saute, un prix au mois. Il remercie toujours. « Rentabilisé en… » ne s'affiche que si la personne a donné le prix de ses repas.
- Le rappel promis dans l'écran « essayer » est réel (`src/lib/trial.ts`) : changer la durée de l'essai oblige à changer les deux.
- Les couleurs de ces écrans sont écrites dans `accueil.css` et `scenes.js` : c'est une exception au thème, comme `Brocco.tsx`.
- Tout est embarqué dans `ressources.json` (photos, objets, polices) : rien à charger par le réseau. Un dîner ajouté au catalogue n'apparaît ici qu'une fois sa photo rangée avec `scripts/3d/accueil/range.py`.
- `patches/` corrige `@expo/dom-webview` (erreur « Unable to find the 'DomWebView' view » au lancement). À revoir à chaque changement de SDK.
- Le prix, les paliers et la limite de mélanges sont dans `src/lib/premium.ts`.
