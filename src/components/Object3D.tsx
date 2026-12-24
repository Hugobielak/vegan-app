import { Image, type ImageSource } from 'expo-image';
import type { ScanVerdict } from '@/lib/database.types';

/** Objets 3D, rendus dans la même lumière que les décors. Ils remplacent les icônes aux endroits importants. */
const OBJECTS = {
  scan: require('../../assets/images/objets/scan.webp') as ImageSource,
  courses: require('../../assets/images/objets/courses.webp') as ImageSource,
  cuisine: require('../../assets/images/objets/cuisine.webp') as ImageSource,
  flamme: require('../../assets/images/objets/flamme.webp') as ImageSource,
  question: require('../../assets/images/objets/question.webp') as ImageSource,
  'sceau-vegan': require('../../assets/images/objets/sceau-vegan.webp') as ImageSource,
  'sceau-vegetarien': require('../../assets/images/objets/sceau-vegetarien.webp') as ImageSource,
  'sceau-non_vegan': require('../../assets/images/objets/sceau-non.webp') as ImageSource,
  'sceau-inconnu': require('../../assets/images/objets/sceau-inconnu.webp') as ImageSource,
};
export type ObjectName = keyof typeof OBJECTS;

export function Object3D({ name, size }: { name: ObjectName; size: number }) {
  return <Image source={OBJECTS[name]} style={{ width: size, height: size }} contentFit="contain" accessible={false} />;
}

export const Seal = ({ verdict, size }: { verdict: ScanVerdict; size: number }) => <Object3D name={`sceau-${verdict}`} size={size} />;
