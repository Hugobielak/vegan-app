import { useState } from 'react';
import { Redirect, router } from 'expo-router';
import { Parcours } from '@/components/accueil/Parcours';
import { usePremium } from '@/lib/premium';

/** Le paywall ouvert depuis l'app : le dernier choix de l'accueil, avec une croix pour revenir. */
export default function PremiumScreen() {
  const { premium } = usePremium();
  // Seul l'état à l'ouverture compte : un achat fait ici se termine normalement.
  const [already] = useState(premium);
  if (already) return <Redirect href="/profil" />;
  return <Parcours depart="duo" onFin={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;
}
