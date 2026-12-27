import { makeMutable } from 'react-native-reanimated';
import { colors } from '@/theme/theme';

/** Couleur de la barre d'onglets sur l'accueil. L'accueil l'écrit à chaque image, la barre la lit, sans rendu de React. */
export const barCloth = makeMutable<string>(colors.surface);
