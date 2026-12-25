export type Depart = 'ouverture' | 'duo';
export type Vibration = 'doux' | 'fort' | 'succes';
export type Periode = 'an' | 'mois';
export type Lien = 'conditions' | 'confidentialite' | 'restaurer';
/** Ce qui bloque : choisit la démo montrée en premier et le titre du paywall. */
export type Frein = 'etiquettes' | 'idees' | 'temps';
export type Raison = 'sante' | 'planete' | 'animaux' | 'budget';
/** Un dîner du catalogue, réduit à ce que l'accueil montre. `x` : les aliments qu'on peut écarter présents dedans. */
export type Plat = { id: string; t: string; m: number; p: number; g: number; x: string[] };
export type Reponses = { raison: Raison | null; table: number; minutes: number; evite: string[]; menu: string[] };
export type OptionsAccueil = {
  plats: Plat[];
  /** Déjà connues quand le paywall s'ouvre depuis l'app. */
  reponses?: Omit<Reponses, 'menu'>;
  depart: Depart;
  /** Ouvert depuis l'app : on affiche une croix, et l'écran se ferme après le choix. */
  paywall: boolean;
  /** Déjà Premium : l'accueil revu depuis le profil saute le paywall. */
  premium: boolean;
  marges: { haut: number; bas: number };
  prix: number[];
  prixConseille: number;
  /** Prix fixe de l'abonnement au mois. */
  mensuel: number;
  pret: () => Promise<void>;
  vibre: (genre: Vibration) => Promise<void>;
  /** Vrai si l'achat est fait. */
  acheter: (prix: number, periode: Periode) => Promise<boolean>;
  /** Le téléphone peut-il prévenir avant la fin de l'essai ? Sinon, l'interrupteur n'est pas montré. */
  rappels: boolean;
  /** Active ou coupe ce rappel. Renvoie son état réel : faux si l'autorisation est refusée. */
  rappel: (veut: boolean) => Promise<boolean>;
  loi: (lien: Lien) => Promise<void>;
  /** Fin du parcours, avec la recette à ouvrir ou rien. */
  fin: (recette: string | null, reponses: Reponses) => Promise<void>;
  fermer: () => Promise<void>;
};
export function demarre(hote: HTMLElement, options: OptionsAccueil): Promise<void>;
