import { Image, type ImageSource } from 'expo-image';

type Pair = { won: ImageSource; clay: ImageSource };
/** Chaque badge est une médaille 3D. Avant d'être gagnée, elle existe en argile crème. */
const MEDALS = {
  scan1: { won: require('../../assets/images/medailles/scan1.webp'), clay: require('../../assets/images/medailles/scan1-argile.webp') },
  quiz1: { won: require('../../assets/images/medailles/quiz1.webp'), clay: require('../../assets/images/medailles/quiz1-argile.webp') },
  liste1: { won: require('../../assets/images/medailles/liste1.webp'), clay: require('../../assets/images/medailles/liste1-argile.webp') },
  serie3: { won: require('../../assets/images/medailles/serie3.webp'), clay: require('../../assets/images/medailles/serie3-argile.webp') },
  vegan10: { won: require('../../assets/images/medailles/vegan10.webp'), clay: require('../../assets/images/medailles/vegan10-argile.webp') },
  quiz10: { won: require('../../assets/images/medailles/quiz10.webp'), clay: require('../../assets/images/medailles/quiz10-argile.webp') },
  serie7: { won: require('../../assets/images/medailles/serie7.webp'), clay: require('../../assets/images/medailles/serie7-argile.webp') },
  scan50: { won: require('../../assets/images/medailles/scan50.webp'), clay: require('../../assets/images/medailles/scan50-argile.webp') },
  serie30: { won: require('../../assets/images/medailles/serie30.webp'), clay: require('../../assets/images/medailles/serie30-argile.webp') },
} satisfies Record<string, Pair>;
export type MedalId = keyof typeof MEDALS;

export function Medal({ id, won, size }: { id: MedalId; won: boolean; size: number }) {
  return <Image source={won ? MEDALS[id].won : MEDALS[id].clay} style={{ width: size, height: size }} contentFit="contain" accessible={false} />;
}
