# Direction visuelle : le studio de Brocco

Hugo veut une très haute valeur perçue, douce, et rien qui ressemble à un modèle tout fait.

## Règles

1. Un seul moment fort par écran : un décor 3D (`Scene`), une grande photo ou un objet 3D (`Object3D`, `Medal`). Le reste est calme.
2. Un seul titre `display` par écran, aligné à gauche. Les titres de section font 23 à 25 px.
3. Le contenu est posé sur le fond crème et séparé par des filets (`colors.hairline`) et du vide (26 à 38 px). Une carte blanche ne sert que pour ce qui se touche.
4. Interdit : l'icône fine dans un carré pastel, la rangée de tuiles pastel, la pastille de couleur pour une simple information. Une information s'écrit en texte.
5. Les vraies photos sont grandes. Un texte posé sur une photo passe par `PhotoShade`, sans panneau blanc.
6. Une petite fenêtre est toujours un `Sheet`. Jamais d'`Alert` ni de bandeau qui rebondit.
7. Mouvement : 240 à 450 ms, sortie douce, sans rebond. Le rebond est réservé au sceau du verdict et au toucher.
8. Ombre `lift` pour les photos et les objets posés, `shadow` pour les boutons et les champs.

Les décors et les objets sont calculés avec Blender, dans la même lumière que Brocco. Les scripts sont dans `scripts/3d`.

## Le mélangeur (`/melange`)

- Les aliments de `Food3D.tsx` existent en deux images, endormi et réveillé. Pour en changer un, remplacer `assets/images/aliments/nom.webp` et `nom-dodo.webp` (carré, fond transparent). Leur `tint`, qui colore la soupe, est la seule couleur écrite hors du thème avec celles de `Brocco.tsx`.
- Tout le déroulé du mélange est dans `components/melange/stage.ts`. Une seule horloge fait bouger la ronde, la marmite et la vapeur ; elle s'arrête quand l'écran est caché.
- Scripts : `aliment.py`, `marmite.py`, `studio.py melange`, puis `post_aliments.py` et `post_marmite.py`.

## Brocco animé

- Une animation par humeur, 24 images par seconde, dans `assets/images/brocco/anim-*.webp`. `Brocco.tsx` choisit la bonne et ne la joue que si l'écran est visible.
- Le salut, le repos, le saut de joie, l'inquiet et la marmite viennent de vidéos (`scripts/brocco/clip.py`). La loupe et la toque sont animées à partir d'une image fixe (`scripts/brocco/pose.py`).
- Toucher Brocco déclenche le saut de joie.

## Médailles

- Une médaille gagnée n'ouvre jamais de fenêtre toute seule. Elle attend sur le socle de l'accueil et dans le profil, et c'est la personne qui l'ouvre.

## Accueil

- Trois choses, dans cet ordre : scanner, choisir quoi manger, le défi du jour en une ligne. Le reste (série, collection, derniers produits) vit dans le profil.
- Le socle de gauche porte la dernière médaille gagnée. Le décor reste vide autour.

## Le mode cuisine (`/cuisine/[id]`)

- La marmite (`components/recettes/Marmite.tsx`) garde ce qui a été ajouté depuis la première étape. Elle sert aussi de minuteur, et on peut la remuer au doigt.
- À la dernière étape, la cuillère plonge. « C’est prêt ! » lance le final de 3 secondes : le tourbillon avale tout, puis la photo du plat en sort. Toucher l'écran le passe, et il n'est pas joué si les animations sont réduites dans les réglages du téléphone.
- Le liquide est celui du mélangeur (`assets/images/melange`). La marmite seule vient de `scripts/3d/marmite_cuisine.py`, avec la même caméra : changer l'une oblige à refaire l'autre.
