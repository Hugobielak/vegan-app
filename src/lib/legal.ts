import { Linking } from 'react-native';
import { openBrowserAsync } from 'expo-web-browser';

/** Page publique, la même que dans la fiche App Store. À mettre à jour avant d'utiliser de nouvelles données. */
const PRIVACY_URL = 'https://claude.ai/artifact/HNydTzzCXagYvya4zgnhgu';

/** Ouvre la politique de confidentialité sans quitter l'app, sinon dans le navigateur. */
export const openPrivacy = () => openBrowserAsync(PRIVACY_URL).catch(() => Linking.openURL(PRIVACY_URL)).catch(() => {});
