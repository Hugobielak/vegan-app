import { router } from 'expo-router';
import { Parcours } from '@/components/accueil/Parcours';
import { finishOnboarding } from '@/lib/habits';

/** Premier lancement : le parcours en 3D, qui finit sur une recette ou sur l'accueil. */
export default function Bienvenue() {
  function finish(recette: string | null) {
    finishOnboarding();
    // Laisse la navigation ouvrir les onglets avant d'y aller.
    if (recette) setTimeout(() => router.push({ pathname: '/recette/[id]', params: { id: recette } }), 60);
  }
  return <Parcours depart="ouverture" onFin={finish} />;
}
