import { ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { AppText, PressableScale } from '@/components/ui';
import { Seal } from '@/components/Object3D';
import { productLabel } from '@/lib/label';
import { openProduct } from '@/lib/openProduct';
import type { Scan } from '@/lib/database.types';
import { cachedProduct } from '@/lib/openFoodFacts';
import { VERDICT_LABEL, VERDICT_TONE } from '@/lib/scans';
import { colors, lift, tones } from '@/theme/theme';

const W = 128;

/** Les derniers produits, en vraies photos, comme sur une étagère. */
export function ProductShelf({ scans }: { scans: Scan[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 26, gap: 18 }}>
      {scans.map((s) => {
        const p = cachedProduct(s.ean);
        const image = p?.image_front_url || p?.image_front_small_url;
        const tone = tones[VERDICT_TONE[s.verdict]];
        return (
          <PressableScale key={s.id} accessibilityLabel={`${productLabel(s.product_name ?? '') || s.ean}, ${VERDICT_LABEL[s.verdict]}`} onPress={() => openProduct(s.ean)} style={{ width: W, gap: 11 }}>
            <View>
              <View style={[{ width: W, height: 158, borderRadius: 22, padding: 5, backgroundColor: colors.surface }, lift]}>
                <View style={{ flex: 1, borderRadius: 17, overflow: 'hidden', backgroundColor: tone.bg, alignItems: 'center', justifyContent: 'center', padding: image ? 0 : 12 }}>
                  {image ? (
                    <Image source={image} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={220} />
                  ) : (
                    <AppText variant="h2" numberOfLines={4} style={{ fontSize: 17, lineHeight: 21, textAlign: 'center', color: tone.fg }}>{productLabel(s.product_name ?? '') || s.ean}</AppText>
                  )}
                </View>
              </View>
              <View style={{ position: 'absolute', right: -12, top: -12 }}><Seal verdict={s.verdict} size={50} /></View>
            </View>
            <AppText variant="label" numberOfLines={2} style={{ lineHeight: 18 }}>{productLabel(s.product_name ?? '') || s.ean}</AppText>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}
