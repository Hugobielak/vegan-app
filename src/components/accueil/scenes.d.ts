export type Depart = 'ouverture' | 'duo';
export type Vibration = 'doux' | 'fort' | 'succes';
export type Periode = 'an' | 'mois';
export type Lien = 'conditions' | 'confidentialite' | 'restaurer';
export type OptionsAccueil = {
  depart: Depart;
  /** Ouvert depuis l'app : on affiche une croix, et l'écran se ferme après le choix. */
  paywall: boolean;
  marges: { haut: number; bas: number };
  prix: number[];
  prixConseille: number;
  /** Prix fixe de l'abonnement au mois. */
  mensuel: number;
  pret: () => Promise<void>;
  vibre: (genre: Vibration) => Promise<void>;
  /** Vrai si l'achat est fait. */
  acheter: (prix: number, periode: Periode) => Promise<boolean>;
  loi: (lien: Lien) => Promise<void>;
  /** Fin du parcours, avec la recette à ouvrir ou rien. */
  fin: (recette: string | null) => Promise<void>;
  fermer: () => Promise<void>;
};
export function demarre(hote: HTMLElement, options: OptionsAccueil): Promise<void>;
