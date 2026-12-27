import { Redirect } from 'expo-router';

/** Lien périmé ou mal recopié : on revient à l'accueil plutôt que d'afficher une page d'erreur en anglais. */
export default function NotFound() {
  return <Redirect href="/" />;
}
