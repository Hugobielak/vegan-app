import { router } from 'expo-router';
import { Parcours } from '@/components/accueil/Parcours';

/** Le paywall ouvert depuis l'app : le dernier choix de l'accueil, avec une croix pour revenir. */
export default function PremiumScreen() {
  return <Parcours depart="duo" onFin={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;
}
