import { router } from 'expo-router';

export const openProduct = (ean: string) => router.push({ pathname: '/produit/[ean]', params: { ean } });
