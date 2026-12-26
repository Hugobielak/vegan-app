import { router } from 'expo-router';
import { NO_LIMIT, Parcours } from '@/components/accueil/Parcours';
import type { Reponses } from '@/components/accueil/scenes';
import { useAuth } from '@/lib/auth';
import { setTastes } from '@/lib/gouts';
import { finishOnboarding } from '@/lib/habits';
import { justBought, offerRecipe } from '@/lib/premium';
import { findRecipe, useCarnet } from '@/lib/recipes';
import { planRecipes } from '@/lib/semaine';

/** Premier lancement : le parcours, qui finit sur une recette ou sur l'accueil. Les réponses règlent l'app. */
export default function Bienvenue() {
  const { updateProfile } = useAuth();
  const carnet = useCarnet();

  function finish(recette: string | null, reponses?: Reponses) {
    if (reponses) {
      setTastes({ minutes: reponses.minutes >= NO_LIMIT ? null : reponses.minutes, avoid: reponses.evite, likes: reponses.aime });
      void updateProfile({ first_name: reponses.nom || null, household_size: reponses.table, budget_per_meal: reponses.budget });
      // La semaine montrée fait partie de Premium : elle est posée dans le menu si la personne l'a pris.
      if (justBought()) planRecipes(reponses.menu.map((id) => findRecipe(carnet, id)).filter((r) => !!r), carnet);
    }
    if (recette) offerRecipe(recette);
    finishOnboarding();
    // Laisse la navigation ouvrir les onglets avant d'y aller.
    if (recette) setTimeout(() => router.push({ pathname: '/recette/[id]', params: { id: recette } }), 60);
  }
  return <Parcours depart="ouverture" onFin={finish} />;
}
