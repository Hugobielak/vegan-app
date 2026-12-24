import type { ImageSource } from 'expo-image';
import type { Recipe, Tag } from '@/lib/recipes';
import { parseIngredient } from '@/lib/quantities';

/**
 * Catalogue maison, livré avec l'app : il s'ouvre sans réseau.
 * Prix et protéines sont des estimations par portion. Photos : Unsplash.
 * Un minuteur se note en minutes, en deuxième position de l'étape.
 */
type Entry = {
  id: string; title: string; pitch: string; photo: ImageSource; minutes: number; servings: number; price: number; protein: number; tags: Tag[];
  ingredients: string[]; steps: (string | [string, number])[];
};

const ENTRIES: Entry[] = [
  {
    id: 'curry-chou-fleur', title: 'Curry de chou-fleur au lait de coco', pitch: 'Doux, crémeux, tout dans la même casserole.',
    photo: require('../../assets/images/recettes/curry-chou-fleur.jpg'), minutes: 30, servings: 4, price: 1.9, protein: 12, tags: ['plat', 'budget'],
    ingredients: ['1 chou-fleur', '2 carottes', '150 g de petits pois surgelés', '1 oignon', '2 gousses d’ail', '40 cl de lait de coco', '400 g de tomates pelées', '2 c. à s. de curry', '1 c. à s. d’huile d’olive', '250 g de riz basmati', 'Coriandre'],
    steps: ['Coupe le chou-fleur en petits bouquets et les carottes en dés. Émince l’oignon et l’ail.', ['Fais revenir l’oignon et l’ail dans l’huile, à feu moyen, jusqu’à ce qu’ils soient dorés.', 4], 'Ajoute le curry et mélange 30 secondes, le temps que ça sente bon.', ['Verse les tomates pelées et le lait de coco. Ajoute le chou-fleur et les carottes, couvre et laisse mijoter.', 18], ['Pendant ce temps, fais cuire le riz.', 11], ['Ajoute les petits pois au curry et termine la cuisson.', 3], 'Goûte, sale, puis sers avec le riz et la coriandre.'],
  },
  {
    id: 'bowl-proteine', title: 'Bowl patate douce et pois chiches', pitch: 'Complet, coloré, parfait pour le lendemain midi.',
    photo: require('../../assets/images/plats/bowl.jpg'), minutes: 30, servings: 2, price: 3.1, protein: 19, tags: ['plat', 'proteine'],
    ingredients: ['1 patate douce', '1 boîte de pois chiches', '1 avocat', '150 g de tomates cerises', '100 g de chou rouge', '2 poignées de salade', '2 c. à s. de tahini', '1 citron', '1 c. à s. d’huile d’olive', '1 c. à c. de paprika'],
    steps: ['Préchauffe le four à 200 °C. Coupe la patate douce en cubes.', ['Mélange la patate douce avec l’huile et le paprika, puis enfourne.', 25], 'Rince et égoutte les pois chiches. Émince le chou rouge, coupe les tomates cerises en deux.', 'Prépare la sauce : tahini, jus de citron, 2 cuillères d’eau et une pincée de sel.', 'Répartis la salade, les pois chiches, les légumes et la patate douce dans deux bols. Ajoute l’avocat et la sauce.'],
  },
  {
    id: 'tacos-pois-chiches', title: 'Tacos de pois chiches épicés', pitch: 'Le repas du vendredi soir, prêt en 20 minutes.',
    photo: require('../../assets/images/plats/tacos.jpg'), minutes: 20, servings: 2, price: 2.4, protein: 16, tags: ['plat', 'rapide', 'budget'],
    ingredients: ['6 petites tortillas', '1 boîte de pois chiches', '1 avocat', '2 tomates', '1 oignon rouge', '1 citron vert', '1 c. à c. de cumin', '1 c. à c. de paprika', '1 c. à s. d’huile d’olive', 'Coriandre'],
    steps: ['Égoutte les pois chiches et sèche-les dans un torchon propre.', ['Fais-les dorer à la poêle avec l’huile, le cumin et le paprika.', 8], 'Coupe les tomates en dés, émince l’oignon rouge et tranche l’avocat.', ['Réchauffe les tortillas dans une poêle sans matière grasse.', 1], 'Garnis chaque tortilla, puis termine avec la coriandre et un filet de citron vert.'],
  },
  {
    id: 'penne-lentilles', title: 'Penne bolognaise de lentilles', pitch: 'Le goût du dimanche, pour moins de 2 €.',
    photo: require('../../assets/images/recettes/penne-lentilles.jpg'), minutes: 35, servings: 4, price: 1.4, protein: 21, tags: ['plat', 'budget', 'proteine'],
    ingredients: ['400 g de penne', '200 g de lentilles corail', '800 g de tomates pelées', '1 carotte', '1 oignon', '2 gousses d’ail', '2 c. à s. de concentré de tomate', '2 c. à s. d’huile d’olive', '2 c. à s. de levure maltée', '1 c. à c. d’origan'],
    steps: ['Hache finement la carotte, l’oignon et l’ail.', ['Fais-les revenir dans l’huile d’olive à feu moyen.', 6], ['Ajoute les lentilles corail, les tomates pelées, le concentré, l’origan et un verre d’eau. Laisse mijoter en remuant de temps en temps.', 20], ['Fais cuire les penne dans une grande casserole d’eau salée.', 10], 'Mélange les penne à la sauce et parsème de levure maltée.'],
  },
  {
    id: 'nouilles-tofu', title: 'Nouilles sautées au tofu et sésame', pitch: 'Croustillant, sucré-salé, meilleur qu’à emporter.',
    photo: require('../../assets/images/recettes/nouilles-tofu.jpg'), minutes: 20, servings: 2, price: 2.6, protein: 24, tags: ['plat', 'rapide', 'proteine'],
    ingredients: ['200 g de nouilles de riz', '200 g de tofu ferme', '100 g d’épinards', '1 carotte', '3 c. à s. de sauce soja', '1 c. à s. de sirop d’érable', '1 c. à c. de purée de piment', '1 gousse d’ail', '1 c. à s. d’huile de sésame', '1 c. à s. de graines de sésame'],
    steps: [['Fais tremper les nouilles dans de l’eau bouillante, hors du feu.', 6], 'Presse le tofu dans un torchon, puis émiette-le grossièrement.', ['Fais dorer le tofu dans l’huile de sésame, sans trop remuer.', 7], 'Mélange la sauce soja, le sirop d’érable, le piment et l’ail râpé.', ['Ajoute la carotte râpée, les épinards, les nouilles et la sauce. Fais sauter à feu vif.', 2], 'Parsème de graines de sésame et sers aussitôt.'],
  },
  {
    id: 'veloute-courge', title: 'Velouté de courge rôtie', pitch: 'La courge passe au four : tout le goût est là.',
    photo: require('../../assets/images/recettes/veloute-courge.jpg'), minutes: 45, servings: 4, price: 1.3, protein: 7, tags: ['soupe', 'budget'],
    ingredients: ['1 kg de courge butternut', '1 oignon', '2 gousses d’ail', '75 cl de bouillon de légumes', '10 cl de crème de coco', '100 g de tofu nature', '30 g de graines de courge', '2 c. à s. d’huile d’olive', '1 pincée de piment doux'],
    steps: ['Préchauffe le four à 200 °C. Coupe la courge en gros cubes et l’oignon en quartiers.', ['Dispose la courge, l’oignon et l’ail sur une plaque, arrose d’huile et enfourne.', 30], 'Mixe les légumes rôtis avec le bouillon chaud et la crème de coco.', 'Coupe le tofu en petits dés, sale-les bien.', 'Sers le velouté avec le tofu, les graines de courge et une pincée de piment doux.'],
  },
  {
    id: 'farfalles-pesto', title: 'Farfalles au pesto de roquette', pitch: 'Tiède ou froid, à emporter partout.',
    photo: require('../../assets/images/recettes/farfalles-pesto.jpg'), minutes: 15, servings: 2, price: 2.2, protein: 15, tags: ['plat', 'rapide'],
    ingredients: ['200 g de farfalles', '60 g de roquette', '1 bouquet de basilic', '40 g de noix de cajou', '150 g de tomates cerises', '1 gousse d’ail', '4 c. à s. d’huile d’olive', '1 c. à s. de levure maltée', '1 citron'],
    steps: [['Fais cuire les farfalles dans un grand volume d’eau salée.', 10], 'Mixe la moitié de la roquette avec le basilic, les noix de cajou, l’ail, l’huile, la levure maltée et le jus du citron.', 'Coupe les tomates cerises en deux.', 'Mélange les farfalles égouttées au pesto avec une cuillère d’eau de cuisson. Ajoute les tomates et le reste de roquette.'],
  },
  {
    id: 'curry-aubergine', title: 'Curry d’aubergine fondante', pitch: 'Des aubergines qui fondent dans une sauce tomate épicée.',
    photo: require('../../assets/images/recettes/curry-aubergine.jpg'), minutes: 40, servings: 4, price: 1.8, protein: 10, tags: ['plat', 'budget'],
    ingredients: ['3 aubergines', '1 boîte de pois chiches', '400 g de tomates pelées', '20 cl de lait de coco', '1 oignon', '2 gousses d’ail', '1 morceau de gingembre', '2 c. à s. de curry', '3 c. à s. d’huile', '1 bouquet de coriandre'],
    steps: ['Coupe les aubergines en gros cubes et sale-les.', ['Fais dorer les aubergines dans l’huile à feu vif, en deux fois si besoin.', 10], ['Ajoute l’oignon émincé, l’ail et le gingembre râpé, puis le curry.', 4], ['Verse les tomates, le lait de coco et les pois chiches égouttés. Couvre et laisse mijoter à feu doux.', 20], 'Écrase quelques morceaux pour épaissir la sauce. Couvre de coriandre hachée.'],
  },
  {
    id: 'houmous', title: 'Houmous tout doux', pitch: 'Dix minutes, un mixeur, et plus jamais celui du rayon frais.',
    photo: require('../../assets/images/recettes/houmous.jpg'), minutes: 10, servings: 4, price: 0.8, protein: 9, tags: ['rapide', 'budget'],
    ingredients: ['1 boîte de pois chiches', '3 c. à s. de tahini', '1 citron', '1 gousse d’ail', '2 c. à s. d’huile d’olive', '1 c. à c. de cumin', '1 pincée de paprika'],
    steps: ['Égoutte les pois chiches et garde leur eau. Mets-en une petite poignée de côté.', ['Mixe le tahini et le jus de citron seuls, jusqu’à ce que ça blanchisse.', 1], ['Ajoute les pois chiches, l’ail, le cumin et 4 cuillères de leur eau. Mixe longtemps : c’est ce qui le rend doux.', 3], 'Étale dans une assiette, creuse un sillon, verse l’huile d’olive et parsème de paprika.'],
  },
  {
    id: 'soupe-tomate-champignons', title: 'Soupe tomate, champignons et haricots', pitch: 'Une soupe qui tient vraiment au corps.',
    photo: require('../../assets/images/recettes/soupe-tomate-champignons.jpg'), minutes: 30, servings: 4, price: 1.5, protein: 11, tags: ['soupe', 'budget'],
    ingredients: ['250 g de champignons de Paris', '1 boîte de haricots blancs', '400 g de tomates pelées', '200 g de tomates cerises', '1 poivron rouge', '1 oignon', '80 cl de bouillon de légumes', '2 poignées d’épinards', '1 c. à s. d’huile d’olive', '1 c. à c. de thym'],
    steps: ['Émince l’oignon, coupe le poivron en dés et les champignons en quartiers.', ['Fais-les revenir dans l’huile d’olive, à feu assez vif.', 6], ['Ajoute les tomates pelées, le bouillon et le thym. Laisse mijoter.', 15], ['Ajoute les haricots égouttés et les tomates cerises coupées en deux.', 4], 'Hors du feu, ajoute les épinards : ils cuisent tout seuls. Sale et poivre.'],
  },
  {
    id: 'nouilles-piment', title: 'Nouilles minute ail et piment', pitch: 'Quand il est tard et que le frigo est vide.',
    photo: require('../../assets/images/recettes/nouilles-piment.jpg'), minutes: 10, servings: 2, price: 1.1, protein: 11, tags: ['plat', 'rapide', 'budget'],
    ingredients: ['200 g de nouilles de blé sans œufs', '3 gousses d’ail', '1 piment rouge', '2 oignons nouveaux', '3 c. à s. de sauce soja', '1 c. à s. de vinaigre de riz', '1 c. à c. de sucre', '2 c. à s. d’huile'],
    steps: [['Fais cuire les nouilles dans l’eau bouillante, puis égoutte-les.', 4], 'Émince l’ail, le piment et les oignons nouveaux.', ['Fais chauffer l’huile et fais-y dorer l’ail et le piment à feu doux.', 2], 'Ajoute la sauce soja, le vinaigre et le sucre, puis les nouilles. Mélange bien.', 'Termine avec les oignons nouveaux.'],
  },
  {
    id: 'salade-chou-kale', title: 'Salade César de chou kale', pitch: 'Pois chiches croustillants et sauce crémeuse au tahini.',
    photo: require('../../assets/images/recettes/salade-chou-kale.jpg'), minutes: 25, servings: 2, price: 2.3, protein: 17, tags: ['salade', 'proteine'],
    ingredients: ['200 g de chou kale', '1 boîte de pois chiches', '3 c. à s. de tahini', '1 citron', '1 c. à s. de moutarde', '1 gousse d’ail', '2 c. à s. d’huile d’olive', '1 c. à s. de câpres'],
    steps: ['Préchauffe le four à 210 °C. Égoutte et sèche bien les pois chiches.', ['Mélange les pois chiches avec la moitié de l’huile et du sel, puis enfourne.', 20], 'Retire les tiges du chou kale et déchire les feuilles.', ['Masse le chou avec le reste d’huile et une pincée de sel : il devient tendre.', 2], 'Mélange le tahini, le citron, la moutarde, l’ail râpé et les câpres hachées. Détends avec un peu d’eau.', 'Mélange le tout et ajoute les pois chiches croustillants.'],
  },
  {
    id: 'pancakes', title: 'Pancakes moelleux à la banane', pitch: 'La banane remplace les œufs. Personne ne devine.',
    photo: require('../../assets/images/recettes/pancakes.jpg'), minutes: 20, servings: 2, price: 1.2, protein: 10, tags: ['dejeuner', 'sucre', 'rapide', 'budget'],
    ingredients: ['150 g de farine', '2 bananes', '20 cl de lait d’avoine', '1 c. à s. de levure chimique', '1 c. à s. d’huile', '1 pincée de sel', '100 g de myrtilles', '2 c. à s. de sirop d’érable'],
    steps: ['Écrase une banane à la fourchette, puis ajoute le lait d’avoine et l’huile.', 'Ajoute la farine, la levure et le sel. Mélange à peine : quelques grumeaux, c’est très bien.', ['Laisse reposer la pâte.', 5], ['Verse des petites louches dans une poêle chaude. Retourne quand des bulles apparaissent.', 2], 'Empile, puis ajoute les myrtilles, l’autre banane en rondelles et le sirop d’érable.'],
  },
  {
    id: 'brownie', title: 'Brownie fondant au chocolat', pitch: 'Sans œuf ni beurre, et encore meilleur le lendemain.',
    photo: require('../../assets/images/recettes/brownie.jpg'), minutes: 40, servings: 8, price: 0.6, protein: 4, tags: ['sucre', 'budget'],
    ingredients: ['200 g de chocolat noir', '180 g de farine', '120 g de sucre', '30 g de cacao', '25 cl de lait de soja', '8 cl d’huile neutre', '1 c. à c. de levure chimique', '1 pincée de sel'],
    steps: ['Préchauffe le four à 180 °C. Tapisse un moule carré de papier cuisson.', ['Fais fondre 150 g de chocolat au bain-marie, puis mélange avec l’huile et le lait de soja.', 4], 'Dans un saladier, mélange la farine, le sucre, le cacao, la levure et le sel.', 'Verse le chocolat dans le mélange sec et remue juste assez pour lisser la pâte.', ['Verse dans le moule et enfourne. Le centre doit rester humide.', 22], ['Laisse refroidir avant de couper. Fais fondre le reste de chocolat pour napper.', 20]],
  },
  {
    id: 'veloute-tomate', title: 'Velouté de tomates au basilic', pitch: 'Le grand classique, avec un nuage de crème de soja.',
    photo: require('../../assets/images/recettes/veloute-tomate.jpg'), minutes: 25, servings: 4, price: 1.2, protein: 6, tags: ['soupe', 'rapide', 'budget'],
    ingredients: ['800 g de tomates pelées', '1 oignon', '2 gousses d’ail', '1 pomme de terre', '50 cl de bouillon de légumes', '10 cl de crème de soja', '2 c. à s. d’huile d’olive', '30 g de graines de courge', '1 bouquet de basilic'],
    steps: [['Fais revenir l’oignon et l’ail émincés dans l’huile d’olive.', 4], ['Ajoute la pomme de terre en petits dés, les tomates et le bouillon. Couvre et laisse cuire.', 16], 'Ajoute la moitié du basilic et mixe jusqu’à ce que ce soit bien lisse.', 'Sers avec un filet de crème de soja, les graines de courge et le reste du basilic.'],
  },
  {
    id: 'salade-arc-en-ciel', title: 'Salade croquante arc-en-ciel', pitch: 'Sept couleurs dans l’assiette, zéro cuisson.',
    photo: require('../../assets/images/plats/salade.jpg'), minutes: 15, servings: 2, price: 2.5, protein: 8, tags: ['salade', 'rapide'],
    ingredients: ['100 g de mâche', '2 carottes', '1 concombre', '150 g de chou rouge', '6 radis', '2 tomates', '2 c. à s. de beurre de cacahuète', '1 c. à s. de sauce soja', '1 citron vert', '30 g de cacahuètes'],
    steps: ['Râpe les carottes, émince finement le chou rouge, tranche le concombre et les radis.', 'Mélange le beurre de cacahuète, la sauce soja, le jus de citron vert et un peu d’eau chaude.', 'Dispose la mâche et les légumes dans deux grandes assiettes.', 'Ajoute la sauce au dernier moment, puis les cacahuètes concassées.'],
  },
  {
    id: 'bouillon-champignons', title: 'Bouillon thaï aux champignons', pitch: 'Léger, parfumé, il réveille en dix gorgées.',
    photo: require('../../assets/images/recettes/bouillon-champignons.jpg'), minutes: 25, servings: 2, price: 2.7, protein: 9, tags: ['soupe'],
    ingredients: ['250 g de champignons', '200 g de potimarron', '2 tiges de citronnelle', '1 morceau de gingembre', '1 l de bouillon de légumes', '2 c. à s. de sauce soja', '1 citron vert', '1 piment rouge', '1 poignée d’herbes fraîches'],
    steps: ['Écrase les tiges de citronnelle avec le plat du couteau et tranche le gingembre.', ['Porte le bouillon à frémissement avec la citronnelle et le gingembre.', 8], ['Ajoute le potimarron en morceaux.', 7], ['Ajoute les champignons émincés et la sauce soja.', 4], 'Hors du feu, ajoute le jus de citron vert, le piment et les herbes. Laisse la citronnelle au fond du bol.'],
  },
  {
    id: 'salade-bocal', title: 'Salade en bocal à emporter', pitch: 'Prépare-la ce soir, secoue-la demain midi.',
    photo: require('../../assets/images/recettes/salade-bocal.jpg'), minutes: 20, servings: 2, price: 3.2, protein: 20, tags: ['salade', 'proteine', 'rapide'],
    ingredients: ['150 g de boulgour', '200 g de tofu fumé', '1 avocat', '150 g de tomates cerises', '1 poivron jaune', '1 oignon rouge', '2 poignées de salade', '3 c. à s. d’huile d’olive', '1 citron', '2 c. à s. de graines de courge'],
    steps: [['Fais cuire le boulgour, puis laisse-le tiédir.', 10], ['Coupe le tofu fumé en dés et fais-le dorer à la poêle.', 5], 'Mélange l’huile et le jus de citron, puis verse au fond de deux bocaux.', 'Empile dans l’ordre : boulgour, tomates, poivron, salade, oignon, avocat, tofu et graines.', 'Ferme et garde au frais jusqu’à deux jours. Secoue juste avant de manger.'],
  },
  {
    id: 'bol-fruits', title: 'Grand bol de fruits et skyr végétal', pitch: 'Le petit-déjeuner qui ressemble à des vacances.',
    photo: require('../../assets/images/recettes/bol-fruits.jpg'), minutes: 10, servings: 2, price: 2.9, protein: 12, tags: ['dejeuner', 'sucre', 'rapide'],
    ingredients: ['300 g de skyr végétal au soja', '1 pomme', '1 poire', '1 banane', '1 kiwi', '1 clémentine', '125 g de framboises', '30 g d’amandes', '1 c. à s. de sirop d’érable'],
    steps: ['Répartis le skyr végétal dans deux bols.', 'Lave les fruits. Tranche la pomme et la poire, coupe la banane et le kiwi, sépare la clémentine en quartiers.', 'Dispose les fruits par couleur sur le skyr.', 'Ajoute les amandes concassées et le sirop d’érable.'],
  },
  {
    id: 'curry-pois-chiches', title: 'Curry de pois chiches, patate douce et épinards', pitch: 'Un seul plat, trois légumes, et du riz pour la sauce.',
    photo: require('../../assets/images/recettes/curry-pois-chiches.jpg'), minutes: 35, servings: 4, price: 1.9, protein: 16, tags: ['plat', 'budget'],
    ingredients: ['2 boîtes de pois chiches', '1 patate douce', '200 g d’épinards', '40 cl de lait de coco', '1 oignon', '2 gousses d’ail', '2 c. à s. de curry', '1 c. à s. d’huile d’olive', '250 g de riz basmati', 'Ciboulette'],
    steps: ['Pèle la patate douce et coupe-la en petits cubes. Émince l’oignon et l’ail.', ['Fais revenir l’oignon et l’ail dans l’huile, puis ajoute le curry.', 4], ['Ajoute la patate douce, le lait de coco et un demi-verre d’eau. Couvre et laisse mijoter.', 15], ['Pendant ce temps, fais cuire le riz.', 11], ['Ajoute les pois chiches égouttés et les épinards. Mélange jusqu’à ce que les épinards tombent.', 4], 'Sale, puis sers avec le riz et la ciboulette ciselée.'],
  },
  {
    id: 'pois-chiches-tomate', title: 'Pois chiches fondants à la tomate', pitch: 'Une boîte de chaque, et le dîner est réglé.',
    photo: require('../../assets/images/recettes/pois-chiches-tomate.jpg'), minutes: 25, servings: 2, price: 1.7, protein: 18, tags: ['plat', 'budget', 'proteine'],
    ingredients: ['1 boîte de pois chiches', '400 g de tomates concassées', '1 oignon', '2 gousses d’ail', '1 poignée d’épinards', '1 c. à c. de cumin', '1 c. à c. de paprika fumé', '1 c. à s. d’huile d’olive', '150 g de riz'],
    steps: ['Émince l’oignon et hache l’ail.', ['Fais revenir l’oignon dans l’huile à feu moyen.', 5], 'Ajoute l’ail, le cumin et le paprika. Mélange 30 secondes.', ['Verse les tomates et les pois chiches égouttés. Laisse réduire sans couvrir.', 14], ['Pendant ce temps, fais cuire le riz.', 11], 'Ajoute les épinards hors du feu, sale et sers sur le riz.'],
  },
  {
    id: 'riz-saute', title: 'Riz sauté aux petits légumes', pitch: 'La meilleure vie possible pour un reste de riz.',
    photo: require('../../assets/images/recettes/riz-saute.jpg'), minutes: 15, servings: 2, price: 1.1, protein: 9, tags: ['plat', 'rapide', 'budget'],
    ingredients: ['300 g de riz cuit de la veille', '2 carottes', '1 botte d’oignons nouveaux', '2 gousses d’ail', '1 morceau de gingembre', '2 c. à s. de sauce soja', '1 c. à s. d’huile de sésame'],
    steps: ['Coupe les carottes en tout petits dés. Émince les oignons nouveaux, l’ail et le gingembre.', ['Fais sauter les carottes dans l’huile de sésame, à feu vif.', 4], 'Ajoute l’ail, le gingembre et le blanc des oignons. Remue 1 minute.', ['Ajoute le riz bien froid et égrène-le à la spatule. Laisse-le griller un peu.', 4], 'Verse la sauce soja, mélange, puis termine avec le vert des oignons.'],
  },
  {
    id: 'tofu-croustillant', title: 'Tofu croustillant ail et piment', pitch: 'Le secret\u00A0: de la fécule et une poêle bien chaude.',
    photo: require('../../assets/images/recettes/tofu-croustillant.jpg'), minutes: 20, servings: 2, price: 2.1, protein: 22, tags: ['plat', 'rapide', 'proteine'],
    ingredients: ['300 g de tofu ferme', '4 c. à s. de fécule de maïs', '2 gousses d’ail', '2 oignons nouveaux', '2 c. à s. de sauce soja', '1 c. à c. de piment en flocons', '1 c. à s. de graines de sésame', '3 c. à s. d’huile neutre'],
    steps: ['Presse le tofu dans un torchon, puis coupe-le en cubes.', 'Mélange les cubes avec la sauce soja, puis enrobe-les de fécule.', ['Fais dorer le tofu dans l’huile bien chaude, en le tournant sur chaque face.', 10], ['Ajoute l’ail haché et le piment, juste le temps qu’ils parfument.', 1], 'Parsème d’oignons nouveaux et de sésame. Mange-le tout de suite, tant que ça croustille.'],
  },
  {
    id: 'tian-aubergine', title: 'Tian d’aubergine, courgette et tomate', pitch: 'Dix minutes de découpe, puis le four fait tout.',
    photo: require('../../assets/images/recettes/tian-aubergine.jpg'), minutes: 65, servings: 4, price: 1.9, protein: 4, tags: ['plat'],
    ingredients: ['2 aubergines', '2 courgettes', '5 tomates', '1 oignon', '3 gousses d’ail', '4 c. à s. d’huile d’olive', '1 c. à s. de thym', '1 c. à s. de graines de sésame'],
    steps: ['Préchauffe le four à 190 °C. Coupe les aubergines, les courgettes et les tomates en rondelles fines.', ['Fais fondre l’oignon et l’ail émincés dans une cuillère d’huile, puis étale-les au fond du plat.', 6], 'Range les rondelles debout, en alternant les couleurs et en les serrant bien.', ['Arrose du reste d’huile, ajoute le thym, sale et enfourne.', 45], 'Parsème de sésame. C’est encore meilleur tiède, avec du pain.'],
  },
  {
    id: 'chou-fleur-roti', title: 'Steaks de chou-fleur, tahini et grenade', pitch: 'Un légume à deux euros qui fait grand restaurant.',
    photo: require('../../assets/images/recettes/chou-fleur-roti.jpg'), minutes: 35, servings: 2, price: 2.3, protein: 11, tags: ['plat'],
    ingredients: ['1 chou-fleur', '1/2 grenade', '3 c. à s. de tahini', '1 citron', '2 c. à s. d’huile d’olive', '1 c. à c. de cumin', '30 g de graines de courge', '1 bouquet de persil'],
    steps: ['Préchauffe le four à 210 °C. Coupe le chou-fleur en tranches épaisses de 2 cm.', ['Badigeonne-les d’huile et de cumin, sale et enfourne. Retourne-les à mi-cuisson.', 25], 'Mélange le tahini, le jus du citron et 3 cuillères d’eau jusqu’à obtenir une sauce lisse.', 'Égrène la grenade et hache le persil.', 'Nappe le chou-fleur de sauce, puis ajoute la grenade, les graines de courge et le persil.'],
  },
  {
    id: 'risotto-champignons', title: 'Risotto crémeux aux champignons', pitch: 'Pas de crème\u00A0: c’est le riz qui fait tout le travail.',
    photo: require('../../assets/images/recettes/risotto-champignons.jpg'), minutes: 35, servings: 3, price: 2.2, protein: 11, tags: ['plat'],
    ingredients: ['300 g de champignons de Paris', '240 g de riz arborio', '1 oignon', '2 gousses d’ail', '90 cl de bouillon de légumes', '10 cl de vin blanc vegan', '2 c. à s. de levure maltée', '2 c. à s. d’huile d’olive', 'Persil'],
    steps: ['Tranche les champignons. Hache l’oignon et l’ail. Garde le bouillon au chaud.', ['Fais dorer les champignons dans une cuillère d’huile, à feu vif, puis réserve-les.', 6], ['Fais fondre l’oignon et l’ail dans le reste d’huile. Ajoute le riz et remue jusqu’à ce qu’il soit nacré.', 4], ['Verse le vin, puis le bouillon louche par louche, en remuant souvent.', 18], 'Hors du feu, ajoute la levure maltée et les champignons. Couvre deux minutes, puis sers avec le persil.'],
  },
  {
    id: 'spaghettis-tomate', title: 'Spaghettis tout à la tomate', pitch: 'Trois tomates différentes, zéro complication.',
    photo: require('../../assets/images/recettes/spaghettis-tomate.jpg'), minutes: 25, servings: 2, price: 1.3, protein: 14, tags: ['plat', 'budget'],
    ingredients: ['200 g de spaghettis', '400 g de tomates pelées', '150 g de tomates cerises', '1 c. à s. de concentré de tomate', '2 gousses d’ail', '3 c. à s. d’huile d’olive', '1 c. à c. d’origan', 'Basilic'],
    steps: [['Fais chauffer doucement l’ail émincé dans l’huile, sans le colorer.', 2], ['Ajoute le concentré, les tomates pelées écrasées et l’origan. Laisse mijoter.', 15], ['Pendant ce temps, fais cuire les spaghettis dans l’eau salée. Garde un verre d’eau de cuisson.', 9], ['Ajoute les tomates cerises à la sauce.', 3], 'Mélange les spaghettis à la sauce avec un peu d’eau de cuisson. Termine avec le basilic.'],
  },
  {
    id: 'falafels', title: 'Falafels dorés au four', pitch: 'Croustillants dehors, moelleux dedans, sans friture.',
    photo: require('../../assets/images/recettes/falafels.jpg'), minutes: 40, servings: 4, price: 1.2, protein: 12, tags: ['plat', 'budget', 'proteine'],
    ingredients: ['2 boîtes de pois chiches', '1 oignon', '3 gousses d’ail', '1 bouquet de persil', '1 bouquet de coriandre', '4 c. à s. de farine de pois chiche', '2 c. à c. de cumin', '1 c. à c. de levure chimique', '3 c. à s. d’huile d’olive'],
    steps: ['Préchauffe le four à 200 °C. Égoutte les pois chiches et sèche-les bien\u00A0: c’est ce qui les fait tenir.', 'Mixe par à-coups les pois chiches, l’oignon, l’ail, le persil, la coriandre et le cumin. Garde des morceaux.', 'Ajoute la farine et la levure, sale, puis forme une vingtaine de boules.', ['Huile-les, pose-les sur une plaque et enfourne. Retourne-les à mi-cuisson.', 25], 'Sers avec du houmous, une salade ou dans un pain pita.'],
  },
  {
    id: 'frites-patate-douce', title: 'Frites de patate douce et sauce au tahini', pitch: 'Au four, bien écartées\u00A0: elles dorent au lieu de ramollir.',
    photo: require('../../assets/images/recettes/frites-patate-douce.jpg'), minutes: 35, servings: 2, price: 1.5, protein: 7, tags: ['budget'],
    ingredients: ['2 patates douces', '1 c. à s. de fécule de maïs', '2 c. à s. d’huile d’olive', '1 c. à c. de paprika fumé', '3 c. à s. de tahini', '1 citron', '1 c. à c. d’origan'],
    steps: ['Préchauffe le four à 220 °C. Coupe les patates douces en bâtonnets réguliers.', 'Mélange-les avec la fécule, puis avec l’huile et le paprika. Ne sale pas encore.', ['Étale-les sans qu’elles se touchent et enfourne. Retourne-les à mi-cuisson.', 25], 'Mélange le tahini, le jus de la moitié du citron, l’origan et 3 cuillères d’eau.', 'Sale les frites à la sortie du four et trempe-les dans la sauce.'],
  },
  {
    id: 'rouleaux-printemps', title: 'Rouleaux de printemps à l’avocat', pitch: 'Frais, croquants, et on les roule à table.',
    photo: require('../../assets/images/recettes/rouleaux-printemps.jpg'), minutes: 25, servings: 2, price: 2.7, protein: 8, tags: ['plat'],
    ingredients: ['8 galettes de riz', '1 avocat', '2 carottes', '1 concombre', '1 laitue', '1 bouquet de menthe', '2 c. à s. de beurre de cacahuète', '2 c. à s. de sauce soja', '1 citron vert'],
    steps: ['Râpe les carottes. Coupe le concombre en bâtonnets et l’avocat en lamelles.', 'Trempe une galette quelques secondes dans l’eau tiède, puis pose-la sur un torchon humide.', 'Au centre, pose la laitue, les légumes, l’avocat et la menthe. Rabats les côtés, puis roule en serrant.', 'Recommence avec les autres galettes.', 'Mélange le beurre de cacahuète, la sauce soja, le jus du citron vert et un peu d’eau. Trempe et savoure.'],
  },
  {
    id: 'salade-lentilles', title: 'Salade de lentilles, concombre et menthe', pitch: 'Elle se bonifie au frigo\u00A0: prépares-en pour deux jours.',
    photo: require('../../assets/images/recettes/salade-lentilles.jpg'), minutes: 30, servings: 4, price: 1.3, protein: 14, tags: ['salade', 'budget', 'proteine'],
    ingredients: ['250 g de lentilles vertes', '1 concombre', '3 tomates', '1 oignon rouge', '1 bouquet de menthe', '1 bouquet de persil', '1 citron', '4 c. à s. d’huile d’olive', '1 c. à c. de moutarde'],
    steps: [['Fais cuire les lentilles dans l’eau froide portée à ébullition. Sale seulement à la fin.', 22], 'Coupe le concombre et les tomates en petits dés. Hache l’oignon rouge et les herbes.', 'Fouette le jus du citron, la moutarde et l’huile.', 'Rince les lentilles à l’eau froide et égoutte-les bien.', 'Mélange le tout, sale, poivre et ajoute quelques feuilles de menthe entières.'],
  },
  {
    id: 'taboule', title: 'Taboulé libanais', pitch: 'Le vrai\u00A0: surtout du persil, et juste un peu de boulgour.',
    photo: require('../../assets/images/recettes/taboule.jpg'), minutes: 25, servings: 4, price: 1.4, protein: 4, tags: ['salade', 'budget'],
    ingredients: ['3 bouquets de persil plat', '1 bouquet de menthe', '4 tomates', '60 g de boulgour fin', '2 oignons nouveaux', '2 citrons', '5 c. à s. d’huile d’olive', '1 laitue'],
    steps: [['Couvre le boulgour du jus des citrons et laisse-le gonfler.', 15], 'Lave et sèche bien le persil et la menthe, puis hache-les au couteau.', 'Coupe les tomates en tout petits dés et émince les oignons nouveaux.', 'Mélange les herbes, le boulgour, l’huile et du sel.', 'Sers sur des feuilles de laitue, avec les tomates par-dessus.'],
  },
  {
    id: 'concombre-ecrase', title: 'Concombre écrasé aux cacahuètes', pitch: 'On tape dessus, et la sauce entre partout.',
    photo: require('../../assets/images/recettes/concombre-ecrase.jpg'), minutes: 10, servings: 2, price: 1.2, protein: 6, tags: ['salade', 'rapide', 'budget'],
    ingredients: ['1 concombre', '40 g de cacahuètes', '1 gousse d’ail', '1 piment rouge', '1 bouquet de coriandre', '1 c. à s. de sauce soja', '1 c. à s. de vinaigre de riz', '1 c. à s. d’huile de sésame'],
    steps: ['Écrase le concombre avec le plat d’un couteau, puis coupe-le en morceaux.', ['Sale-le et laisse-le dégorger dans une passoire.', 5], 'Mélange la sauce soja, le vinaigre, l’huile de sésame, l’ail râpé et le piment émincé.', 'Verse la sauce sur le concombre. Ajoute la coriandre et les cacahuètes concassées.'],
  },
  {
    id: 'guacamole', title: 'Guacamole minute', pitch: 'Écrasé à la fourchette, jamais mixé.',
    photo: require('../../assets/images/recettes/guacamole.jpg'), minutes: 10, servings: 4, price: 1.3, protein: 2, tags: ['rapide', 'budget'],
    ingredients: ['3 avocats', '1 tomate', '1 oignon rouge', '1 citron vert', '1 bouquet de coriandre', '1 pincée de piment', '100 g de chips de maïs'],
    steps: ['Hache finement l’oignon rouge et la coriandre. Coupe la tomate en petits dés.', 'Écrase les avocats à la fourchette avec le jus du citron vert. Garde des morceaux.', 'Ajoute l’oignon, la tomate, la coriandre et le piment. Sale et goûte.', 'Sers tout de suite avec les chips de maïs.'],
  },
  {
    id: 'tartines-avocat', title: 'Tartines avocat, tomates cerises et citron', pitch: 'Le déjeuner de dix minutes qui a l’air d’un brunch.',
    photo: require('../../assets/images/recettes/tartines-avocat.jpg'), minutes: 10, servings: 2, price: 2.2, protein: 8, tags: ['dejeuner', 'rapide'],
    ingredients: ['4 tranches de pain complet', '2 avocats', '150 g de tomates cerises', '1 citron', '1 poignée de basilic', '1 c. à s. de graines de sésame noir', '1 c. à s. d’huile d’olive'],
    steps: [['Fais griller le pain.', 3], 'Tranche finement les avocats et coupe les tomates cerises en deux.', 'Dispose l’avocat sur le pain et arrose-le de jus de citron.', 'Ajoute les tomates, le basilic, le sésame et un filet d’huile. Sale et poivre.'],
  },
  {
    id: 'veloute-carotte', title: 'Velouté de carottes, coco et gingembre', pitch: 'Doux d’abord, puis le gingembre arrive.',
    photo: require('../../assets/images/recettes/veloute-carotte.jpg'), minutes: 35, servings: 4, price: 1.1, protein: 3, tags: ['soupe', 'budget'],
    ingredients: ['800 g de carottes', '1 oignon', '1 morceau de gingembre', '20 cl de lait de coco', '80 cl de bouillon de légumes', '1 c. à c. de curcuma', '1 c. à s. d’huile d’olive', 'Coriandre'],
    steps: ['Coupe les carottes en rondelles. Émince l’oignon et râpe le gingembre.', ['Fais revenir l’oignon et le gingembre dans l’huile avec le curcuma.', 4], ['Ajoute les carottes et le bouillon. Couvre et laisse cuire.', 22], 'Mixe longuement avec presque tout le lait de coco.', 'Verse le reste du lait de coco en spirale et ajoute la coriandre.'],
  },
  {
    id: 'veloute-champignons', title: 'Velouté de champignons rôtis', pitch: 'Un goût de sous-bois, sans une goutte de crème.',
    photo: require('../../assets/images/recettes/veloute-champignons.jpg'), minutes: 30, servings: 4, price: 1.6, protein: 6, tags: ['soupe', 'budget'],
    ingredients: ['600 g de champignons bruns', '1 oignon', '2 gousses d’ail', '80 cl de bouillon de légumes', '40 g de noix de cajou', '2 c. à s. d’huile d’olive', '1 c. à c. de thym', 'Persil'],
    steps: ['Tranche les champignons, émince l’oignon et l’ail.', ['Fais dorer les champignons dans l’huile à feu vif. Mets-en une poignée de côté.', 9], ['Ajoute l’oignon, l’ail et le thym.', 4], ['Verse le bouillon, ajoute les noix de cajou et laisse mijoter.', 12], 'Mixe jusqu’à ce que ce soit lisse. Sers avec les champignons gardés et le persil.'],
  },
  {
    id: 'veloute-poivron', title: 'Velouté de poivrons rouges grillés', pitch: 'Les poivrons noircissent au four, et tout change.',
    photo: require('../../assets/images/recettes/veloute-poivron.jpg'), minutes: 45, servings: 4, price: 1.7, protein: 5, tags: ['soupe', 'budget'],
    ingredients: ['4 poivrons rouges', '400 g de tomates pelées', '1 oignon', '2 gousses d’ail', '60 cl de bouillon de légumes', '10 cl de crème de soja', '30 g de graines de courge', '2 c. à s. d’huile d’olive', 'Persil'],
    steps: ['Préchauffe le four à 220 °C. Coupe les poivrons en deux et retire les graines.', ['Pose les poivrons peau vers le haut avec l’oignon et l’ail. Arrose d’huile et enfourne.', 25], 'Laisse tiédir, puis retire la peau des poivrons.', ['Mets le tout dans une casserole avec les tomates et le bouillon. Laisse mijoter.', 10], 'Mixe, puis sers avec la crème de soja, les graines de courge et le persil.'],
  },
  {
    id: 'porridge-fruits', title: 'Porridge chaud, abricots et framboises', pitch: 'Dix minutes, et tu n’as plus faim jusqu’à midi.',
    photo: require('../../assets/images/recettes/porridge-fruits.jpg'), minutes: 10, servings: 2, price: 1.4, protein: 11, tags: ['dejeuner', 'rapide', 'budget'],
    ingredients: ['100 g de flocons d’avoine', '40 cl de lait d’avoine', '1 banane', '80 g d’abricots secs', '100 g de framboises', '1 c. à s. de purée d’amande', '1 pincée de cannelle'],
    steps: ['Coupe les abricots secs en lamelles et la banane en rondelles.', ['Fais chauffer les flocons, le lait d’avoine, la cannelle et la moitié des abricots en remuant.', 6], 'Quand c’est crémeux, retire du feu et ajoute la purée d’amande.', 'Répartis dans deux bols avec la banane, les framboises et le reste des abricots.'],
  },
  {
    id: 'smoothie-bowl', title: 'Smoothie bowl fraises et banane', pitch: 'Une glace au petit-déjeuner, en toute légalité.',
    photo: require('../../assets/images/recettes/smoothie-bowl.jpg'), minutes: 10, servings: 2, price: 2.3, protein: 8, tags: ['dejeuner', 'rapide', 'sucre'],
    ingredients: ['2 bananes congelées', '200 g de fraises surgelées', '15 cl de yaourt de soja', '1 banane', '100 g de myrtilles', '60 g de granola', '1 c. à s. de graines de chia'],
    steps: ['Mixe les bananes congelées, les fraises et le yaourt de soja. La texture doit rester très épaisse.', 'Verse aussitôt dans deux bols.', 'Coupe la banane fraîche en rondelles.', 'Dispose la banane, les myrtilles, le granola et les graines de chia en lignes, puis mange vite.'],
  },
  {
    id: 'bowl-banane-cacahuete', title: 'Bowl banane, fraises et beurre de cacahuète', pitch: 'Celui d’après le sport.',
    photo: require('../../assets/images/recettes/bowl-banane-cacahuete.jpg'), minutes: 10, servings: 1, price: 2.1, protein: 17, tags: ['dejeuner', 'rapide', 'proteine'],
    ingredients: ['1 banane', '100 g de fraises', '150 g de yaourt de soja', '40 g de granola', '1 c. à s. de beurre de cacahuète', '1 c. à s. de graines de chia', '1 c. à s. de graines de lin', '1 c. à s. de noix de coco râpée'],
    steps: ['Verse le yaourt de soja au fond du bol.', 'Coupe la banane et les fraises, puis range-les côte à côte.', 'Ajoute le granola, une belle cuillère de beurre de cacahuète et la noix de coco.', 'Termine avec les graines de chia et de lin.'],
  },
  {
    id: 'pudding-chia', title: 'Pudding de chia, kiwi et myrtilles', pitch: 'Cinq minutes ce soir, la nuit fait le reste.',
    photo: require('../../assets/images/recettes/pudding-chia.jpg'), minutes: 15, servings: 2, price: 1.9, protein: 10, tags: ['dejeuner', 'sucre'],
    ingredients: ['50 g de graines de chia', '30 cl de lait d’amande', '1 c. à s. de sirop d’érable', '2 kiwis', '100 g de myrtilles', '150 g de yaourt de soja'],
    steps: ['Mélange les graines de chia, le lait d’amande et le sirop d’érable.', ['Attends un peu, puis remue encore\u00A0: ça évite les paquets.', 5], 'Laisse au frais toute la nuit, ou au moins quatre heures.', 'Écrase la moitié des myrtilles. Coupe les kiwis en rondelles et plaque-les contre les verres.', 'Alterne le pudding, le yaourt et les myrtilles.'],
  },
  {
    id: 'banana-bread', title: 'Banana bread aux noix', pitch: 'Pour les bananes toutes noires que personne ne veut.',
    photo: require('../../assets/images/recettes/banana-bread.jpg'), minutes: 65, servings: 8, price: 0.7, protein: 5, tags: ['sucre', 'dejeuner', 'budget'],
    ingredients: ['4 bananes très mûres', '220 g de farine', '90 g de sucre roux', '8 cl d’huile neutre', '8 cl de lait d’avoine', '80 g de noix', '1 sachet de levure chimique', '1 c. à c. de cannelle', '1 pincée de sel'],
    steps: ['Préchauffe le four à 180 °C. Écrase trois bananes à la fourchette.', 'Ajoute le sucre, l’huile et le lait d’avoine, puis mélange.', 'Verse la farine, la levure, la cannelle, le sel et les noix. Mélange juste ce qu’il faut.', 'Verse dans un moule à cake et décore avec la dernière banane en rondelles.', ['Enfourne. C’est prêt quand un couteau ressort sec.', 50], 'Laisse tiédir avant de trancher.'],
  },
  {
    id: 'mousse-chocolat', title: 'Mousse au chocolat magique', pitch: 'L’eau des pois chiches monte en neige. À préparer deux heures avant.',
    photo: require('../../assets/images/recettes/mousse-chocolat.jpg'), minutes: 20, servings: 4, price: 1.0, protein: 4, tags: ['sucre', 'rapide', 'budget'],
    ingredients: ['1 boîte de pois chiches', '150 g de chocolat noir', '2 c. à s. de sucre', '1/2 citron', '125 g de framboises'],
    steps: ['Fais fondre le chocolat au bain-marie, puis laisse-le tiédir.', 'Égoutte les pois chiches et récupère leur eau. Garde-les pour un houmous.', ['Monte l’eau des pois chiches en neige bien ferme avec quelques gouttes de citron. Ajoute le sucre à la fin.', 8], 'Incorpore le chocolat en trois fois, très doucement, à la spatule.', 'Répartis dans des verres et laisse au frais au moins deux heures.', 'Ajoute les framboises au moment de servir.'],
  },
  {
    id: 'creme-chocolat', title: 'Crème au chocolat au tofu soyeux', pitch: 'Lisse et pleine de protéines. À préparer une heure avant.',
    photo: require('../../assets/images/recettes/creme-chocolat.jpg'), minutes: 10, servings: 4, price: 1.1, protein: 8, tags: ['sucre', 'rapide', 'budget'],
    ingredients: ['400 g de tofu soyeux', '150 g de chocolat noir', '3 c. à s. de sirop d’érable', '1 pincée de sel', '125 g de framboises', '10 cl de crème de coco'],
    steps: ['Fais fondre le chocolat au bain-marie.', ['Mixe le tofu soyeux, le chocolat fondu, le sirop d’érable et le sel jusqu’à ce que ce soit parfaitement lisse.', 2], 'Verse dans quatre ramequins et laisse prendre une heure au frais.', 'Ajoute une cuillère de crème de coco fouettée et quelques framboises.'],
  },
  {
    id: 'crumble-pommes', title: 'Crumble pommes et avoine', pitch: 'L’odeur de la cuisine quand il fait froid dehors.',
    photo: require('../../assets/images/recettes/crumble-pommes.jpg'), minutes: 45, servings: 4, price: 0.9, protein: 5, tags: ['sucre', 'budget'],
    ingredients: ['5 pommes', '100 g de flocons d’avoine', '80 g de farine', '70 g de sucre roux', '80 g de margarine végétale', '1 c. à c. de cannelle', '1 citron'],
    steps: ['Préchauffe le four à 180 °C. Coupe les pommes en morceaux et mélange-les avec le jus du citron et la cannelle.', 'Du bout des doigts, mélange la farine, les flocons, le sucre et la margarine pour former de grosses miettes.', 'Répartis les pommes dans quatre ramequins et couvre de pâte.', ['Enfourne jusqu’à ce que le dessus soit bien doré.', 30], 'Laisse tiédir un peu avant de servir.'],
  },
  {
    id: 'cookies', title: 'Cookies chocolat et noix', pitch: 'Croquants au bord, fondants au milieu.',
    photo: require('../../assets/images/recettes/cookies.jpg'), minutes: 25, servings: 10, price: 0.5, protein: 3, tags: ['sucre', 'rapide', 'budget'],
    ingredients: ['200 g de farine', '120 g de sucre roux', '100 g de margarine végétale', '4 c. à s. de lait d’avoine', '150 g de chocolat noir', '50 g de noix', '1 c. à c. de levure chimique', '1 pincée de fleur de sel'],
    steps: ['Préchauffe le four à 180 °C. Mélange la margarine et le sucre jusqu’à obtenir une crème.', 'Ajoute le lait d’avoine, puis la farine et la levure.', 'Coupe le chocolat et les noix en gros morceaux et ajoute-les.', 'Forme dix boules, écarte-les sur une plaque et aplatis-les un peu.', ['Enfourne. Ils doivent sembler pas assez cuits\u00A0: ils durcissent en refroidissant.', 11], 'Ajoute la fleur de sel et laisse refroidir sur une grille.'],
  },
];

export const CATALOGUE: Recipe[] = ENTRIES.map(({ ingredients, steps, ...r }) => ({
  ...r,
  source: 'catalogue',
  createdAt: 0,
  ingredients: ingredients.map(parseIngredient),
  steps: steps.map((s) => (typeof s === 'string' ? { text: s, seconds: null } : { text: s[0], seconds: s[1] * 60 })),
}));
