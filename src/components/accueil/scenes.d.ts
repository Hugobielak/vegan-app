/** `ouverture` : le premier lancement. `paywall` : les deux derniers écrans, ouverts depuis l'app. */
export type Depart = 'ouverture' | 'paywall';
export type Vibration = 'doux' | 'fort' | 'succes';
export type Periode = 'an' | 'mois';
export type Lien = 'conditions' | 'confidentialite' | 'restaurer';
/** Fond de l'écran affiché, pour accorder la barre d'état du téléphone. */
export type Teinte = 'clair' | 'sombre';
/** Un dîner du catalogue. `r` : ce qu'il contient et qu'un régime peut exclure. `c` : sa famille, pour varier la semaine. */
export type Plat = { id: string; t: string; m: number; p: number; r: string[]; c: string };
/** `evite` : gluten, soja, noix. `budget` : prix d'un repas aujourd'hui, par personne, ou rien si on ne le connaît pas. */
export type Reponses = { nom: string; table: number; minutes: number; evite: string[]; budget: number | null; aime: string[]; menu: string[] };
export type OptionsAccueil = {
  depart: Depart;
  plats: Plat[];
  /** Nombre de recettes de l'app, et ce que contient chacune. */
  recettes: number;
  regimes: string[][];
  /** Ce qu'on sait déjà de la personne. */
  reponses: Omit<Reponses, 'menu'>;
  /** Déjà Premium : l'accueil revu depuis les réglages saute le paywall. */
  premium: boolean;
  marges: { haut: number; bas: number };
  prix: number[];
  prixConseille: number;
  /** Prix fixe de l'abonnement au mois. */
  mensuel: number;
  /** L'essai gratuit est-il encore possible pour cette personne ? */
  essaiOffert: () => Promise<boolean>;
  pret: () => Promise<void>;
  teinte: (teinte: Teinte) => Promise<void>;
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
/** Hauteur du clavier ouvert, en points, ou 0. */
export function clavier(hauteur: number): void;
export function demarre(hote: HTMLElement, options: OptionsAccueil): Promise<void>;
