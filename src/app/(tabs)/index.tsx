import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Link2, ScanBarcode, ShoppingCart, type LucideIcon } from 'lucide-react-native';
import { AppText, Card, Chip, Screen } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { colors, radius, tones, type Tone } from '@/theme/theme';

function QuickAction({ label, sub, icon: Icon, tone, href }: { label: string; sub: string; icon: LucideIcon; tone: Tone; href: '/scan' | '/carnet' | '/courses' }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.navigate(href)}
      style={({ pressed }) => ({ flex: 1, minHeight: 104, padding: 12, borderRadius: 24, gap: 10, backgroundColor: tones[tone].bg, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.75)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={20} color={tones[tone].fg} strokeWidth={2.2} />
      </View>
      <View>
        <AppText variant="label" style={{ fontSize: 14.5 }}>{label}</AppText>
        <AppText variant="caption" style={{ fontSize: 11.5, color: tones[tone].fg }}>{sub}</AppText>
      </View>
    </Pressable>
  );
}

export default function Home() {
  const done = 3;
  return (
    <Screen>
      <View>
        <AppText variant="caption" style={{ fontSize: 13 }}>Bonjour</AppText>
        <AppText variant="title">Prêt à cuisiner&#160;?</AppText>
      </View>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 10 }}>
        <Brocco mood="happy" size={66} label="Brocco" />
        <View style={{ flex: 1, gap: 8 }}>
          <AppText variant="label" style={{ fontSize: 14.5, lineHeight: 20 }}>Déjà 3 repas vegan cette semaine. Encore 2 et on bat ton record&#160;!</AppText>
          <View style={{ flexDirection: 'row', gap: 5 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <View key={i} style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: i < done ? colors.green : colors.line }} />
            ))}
          </View>
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <QuickAction label="Scanner" sub="Vegan ou pas" icon={ScanBarcode} tone="butter" href="/scan" />
        <QuickAction label="Importer" sub="Lien d'un site" icon={Link2} tone="lav" href="/carnet" />
        <QuickAction label="Courses" sub="Ta liste" icon={ShoppingCart} tone="matcha" href="/courses" />
      </View>

      <AppText variant="h2">Ce soir</AppText>
      <Card style={{ gap: 8, borderRadius: radius.xl }}>
        <Chip label="15 min · 2,20 € / pers." tone="butter" />
        <AppText variant="h2" style={{ fontSize: 18 }}>Buddha bowl pois chiches et avocat</AppText>
        <AppText variant="caption">Les recettes arrivent à l’étape 3.</AppText>
      </Card>
    </Screen>
  );
}
