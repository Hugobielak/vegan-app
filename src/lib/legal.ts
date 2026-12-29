import { Linking, Platform } from 'react-native';
import { openBrowserAsync } from 'expo-web-browser';

/** Page publique, la même que dans les fiches des stores. À mettre à jour avant d'utiliser de nouvelles données. */
const PRIVACY_URL = 'https://claude.ai/artifact/HNydTzzCXagYvya4zgnhgu';

/** Les conditions standard du store, valables tant qu'on n'écrit pas les nôtres. */
const TERMS_URL =
  Platform.OS === 'android' ? 'https://play.google.com/intl/fr_fr/about/play-terms.html' : 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

const open = (url: string) => openBrowserAsync(url).catch(() => Linking.openURL(url)).catch(() => {});
/** Ouvre la politique de confidentialité sans quitter l'app, sinon dans le navigateur. */
export const openPrivacy = () => open(PRIVACY_URL);
export const openTerms = () => open(TERMS_URL);
