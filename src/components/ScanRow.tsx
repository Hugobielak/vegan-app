import { View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Check, ChevronRight, HelpCircle, Milk, X, type LucideIcon } from 'lucide-react-native';
import { AppText, PressableScale } from '@/components/ui';
import { colors, tones } from '@/theme/theme';
import type { Scan, ScanVerdict } from '@/lib/database.types';
import { cachedProduct } from '@/lib/openFoodFacts';
import { VERDICT_LABEL, VERDICT_TONE } from '@/lib/scans';

const ICON: Record<ScanVerdict, LucideIcon> = { vegan: Check, vegetarien: Milk, non_vegan: X, inconnu: HelpCircle };

export const openProduct = (ean: string) => router.push({ pathname: '/produit/[ean]', params: { ean } });

/** Vignette d'un produit : sa photo si on l'a déjà vue, avec la pastille du verdict. */
export function ProductThumb({ ean, verdict, size = 48 }: { ean: string; verdict: ScanVerdict; size?: number }) {
  const p = cachedProduct(ean);
  const image = p?.image_front_small_url || p?.image_front_url;
  const tone = tones[VERDICT_TONE[verdict]];
  const Icon = ICON[verdict];
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: tone.bg, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {/* L'icône reste dessous : elle dépanne si la photo ne charge pas. */}
        <Icon size={size * 0.5} color={tone.fg} strokeWidth={2.6} />
        {image ? <Image source={image} style={{ position: 'absolute', width: size, height: size }} contentFit="cover" transition={200} /> : null}
      </View>
      {image ? (
        <View style={{ position: 'absolute', right: -5, bottom: -4, width: 21, height: 21, borderRadius: 11, backgroundColor: tone.bg, borderWidth: 2, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={11} color={tone.fg} strokeWidth={3.4} />
        </View>
      ) : null}
    </View>
  );
}

export function ScanRow({ scan }: { scan: Scan }) {
  return (
    <PressableScale onPress={() => openProduct(scan.ean)} scaleTo={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 11 }}>
      <ProductThumb ean={scan.ean} verdict={scan.verdict} />
      <View style={{ flex: 1 }}>
        <AppText variant="label" numberOfLines={1} style={{ fontSize: 15 }}>{scan.product_name ?? scan.ean}</AppText>
        <AppText variant="caption" style={{ color: tones[VERDICT_TONE[scan.verdict]].fg }}>{VERDICT_LABEL[scan.verdict]}</AppText>
      </View>
      <ChevronRight size={18} color={colors.faint} />
    </PressableScale>
  );
}
