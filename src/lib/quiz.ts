export type Quiz = { name: string; vegan: boolean; why: string };

/** Le défi du jour : « vegan ou pas ? ». Une question par jour, la même pour tout le monde. */
const QUIZ: Quiz[] = [
  { name: 'La gélatine', vegan: false, why: 'Elle vient de la peau et des os d’animaux. L’agar-agar, tiré d’algues, la remplace très bien.' },
  { name: 'Le beurre de cacao', vegan: true, why: 'Malgré son nom, c’est la matière grasse de la fève de cacao. Aucun lait dedans.' },
  { name: 'Le carmin (E120)', vegan: false, why: 'Ce colorant rouge est tiré de la cochenille, un petit insecte.' },
  { name: 'L’agar-agar', vegan: true, why: 'C’est un gélifiant extrait d’algues rouges.' },
  { name: 'Le parmesan', vegan: false, why: 'En plus du lait, il contient de la présure, prise dans l’estomac de jeunes veaux. Il n’est donc même pas végétarien.' },
  { name: 'La levure de boulanger', vegan: true, why: 'C’est un champignon microscopique, pas un animal.' },
  { name: 'La sauce Worcestershire', vegan: false, why: 'La recette traditionnelle contient des anchois. Il existe des versions sans.' },
  { name: 'Le tempeh', vegan: true, why: 'Ce sont des graines de soja fermentées, riches en protéines.' },
  { name: 'La caséine', vegan: false, why: 'C’est la principale protéine du lait. On la croise parfois dans des produits « sans lactose ».' },
  { name: 'Le seitan', vegan: true, why: 'Il est fait de gluten de blé. Sa texture rappelle la viande.' },
  { name: 'La gomme-laque (E904)', vegan: false, why: 'Cette résine qui fait briller certains bonbons est sécrétée par un insecte.' },
  { name: 'Le lait de coco', vegan: true, why: 'De la chair de coco râpée et de l’eau, rien d’autre à l’origine.' },
  { name: 'Le pesto classique', vegan: false, why: 'Il contient du parmesan ou du pecorino. Avec de la levure maltée, il devient vegan.' },
  { name: 'La pectine', vegan: true, why: 'Elle vient des fruits, surtout des pommes et des agrumes. C’est elle qui fait prendre la confiture.' },
  { name: 'Le lactosérum', vegan: false, why: 'C’est le petit-lait. On le lit aussi « whey » sur les étiquettes.' },
  { name: 'La baguette de tradition', vegan: true, why: 'Farine de blé, eau, sel et levure ou levain. Pas de lait ni de beurre.' },
  { name: 'Le miel', vegan: false, why: 'Il est produit par les abeilles. Le sirop d’agave ou d’érable fait le même travail.' },
  { name: 'Le tahini', vegan: true, why: 'C’est une purée de graines de sésame, la base du houmous.' },
  { name: 'La guimauve du commerce', vegan: false, why: 'Elle contient presque toujours de la gélatine. Cherche une version à la pectine ou aux algues.' },
  { name: 'L’aquafaba', vegan: true, why: 'C’est l’eau des pois chiches en boîte. Elle monte en neige comme des blancs d’œufs.' },
  { name: 'La cire d’abeille (E901)', vegan: false, why: 'Elle enrobe certains fruits et bonbons. La cire de carnauba, elle, est végétale.' },
  { name: 'Les pâtes sèches classiques', vegan: true, why: 'De la semoule de blé dur et de l’eau. Vérifie seulement qu’il n’y a pas « aux œufs ».' },
  { name: 'Le ghee', vegan: false, why: 'C’est du beurre clarifié, très utilisé dans la cuisine indienne.' },
  { name: 'La feuille de nori', vegan: true, why: 'C’est une algue séchée. Elle apporte un goût de mer sans poisson.' },
  { name: 'Le surimi', vegan: false, why: 'C’est une pâte de chair de poisson, souvent liée avec du blanc d’œuf.' },
  { name: 'La pâte miso', vegan: true, why: 'Du soja fermenté, du sel et souvent du riz. La soupe toute prête, elle, contient souvent du poisson.' },
  { name: 'Le nuoc-mâm', vegan: false, why: 'C’est une sauce de poisson fermenté. La sauce soja la remplace bien.' },
  { name: 'Le sirop d’agave', vegan: true, why: 'Il est tiré du cœur de l’agave, une plante du Mexique.' },
  { name: 'La lanoline', vegan: false, why: 'C’est la graisse de la laine de mouton. Elle sert souvent à fabriquer la vitamine D3.' },
  { name: 'Le houmous', vegan: true, why: 'Pois chiches, tahini, citron et ail. Un classique vegan depuis toujours.' },
];

export function quizFor(d = new Date()) {
  return QUIZ[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000) % QUIZ.length];
}
