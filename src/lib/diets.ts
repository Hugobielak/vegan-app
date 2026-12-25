import type { Diet } from './database.types';

export const DIETS: { value: Diet; label: string }[] = [
  { value: 'vegan', label: 'Vegan' },
  { value: 'vegetarien', label: 'Végétarien' },
  { value: 'flexitarien', label: 'Flexitarien' },
];
