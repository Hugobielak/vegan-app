import { Linking } from 'react-native';
import { openBrowserAsync } from 'expo-web-browser';

/** Page publique, la même que dans la fiche App Store. À mettre à jour avant d'utiliser de nouvelles données. */
const PRIVACY_URL = 'https://claude.ai/artifact/HNydTzzCXagYvya4zgnhgu';

/** Les conditions standard d'Apple pour les apps, valables tant qu'on n'écrit pas les nôtres. */
const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

const open = (url: string) => openBrowserAsync(url).catch(() => Linking.openURL(url)).catch(() => {});
/** Ouvre la politique de confidentialité sans quitter l'app, sinon dans le navigateur. */
export const openPrivacy = () => open(PRIVACY_URL);
export const openTerms = () => open(TERMS_URL);
