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
];

export const CATALOGUE: Recipe[] = ENTRIES.map(({ ingredients, steps, ...r }) => ({
  ...r,
  source: 'catalogue',
  createdAt: 0,
  ingredients: ingredients.map(parseIngredient),
  steps: steps.map((s) => (typeof s === 'string' ? { text: s, seconds: null } : { text: s[0], seconds: s[1] * 60 })),
}));
