import { View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import { router } from 'expo-router';
import { Link2, PencilLine, ScanBarcode, Timer, type LucideIcon } from 'lucide-react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Appear, AppText, Button, Card, Chip, Screen } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { colors, radius, shadow, tones, type Tone } from '@/theme/theme';

const PHOTOS: { source: ImageSource; rotate: string; x: number; y: number }[] = [
  { source: require('../../../assets/images/plats/salade.jpg'), rotate: '-9deg', x: -88, y: 16 },
  { source: require('../../../assets/images/plats/tacos.jpg'), rotate: '9deg', x: 88, y: 16 },
  { source: require('../../../assets/images/plats/bowl.jpg'), rotate: '0deg', x: 0, y: 0 },
];

const COMING: { icon: LucideIcon; tone: Tone; title: string; text: string }[] = [
  { icon: PencilLine, tone: 'butter', title: 'Tes propres recettes', text: 'Écris-les, ajoute une photo, retrouve-les ici.' },
  { icon: Link2, tone: 'lav', title: 'Import par lien', text: 'Colle l’adresse d’un site, la recette se range toute seule.' },
  { icon: Timer, tone: 'matcha', title: 'Mode cuisine', text: 'Une étape à la fois, avec les minuteurs.' },
];

export default function Carnet() {
  return (
    <Screen>
      <Appear><AppText variant="title" style={{ fontSize: 30, lineHeight: 38 }}>Mon carnet</AppText></Appear>

      <Appear index={1}>
        <Card tone="lav" style={{ borderRadius: radius.xl, alignItems: 'center', paddingTop: 26, paddingBottom: 22, gap: 6 }}>
          <View style={{ height: 176, alignSelf: 'stretch', alignItems: 'center' }}>
            {PHOTOS.map((p, i) => (
              <Animated.View key={i} entering={FadeInUp.delay(220 + i * 110).springify().damping(15)} style={{ position: 'absolute', top: 0 }}>
                <View style={[{ borderRadius: 28, borderWidth: 5, borderColor: colors.white, backgroundColor: colors.white, transform: [{ translateX: p.x }, { translateY: p.y }, { rotate: p.rotate }] }, shadow]}>
                  <Image source={p.source} style={{ width: 128, height: 140, borderRadius: 23 }} contentFit="cover" />
                </View>
              </Animated.View>
            ))}
            <View style={{ position: 'absolute', bottom: -14 }}><Brocco mood="wave" size={82} label="" playful /></View>
          </View>
          <View style={{ height: 14 }} />
          <View><Chip label="En préparation" tone="surface" /></View>
          <AppText variant="h2" style={{ textAlign: 'center' }}>Toutes tes recettes au même endroit</AppText>
          <AppText variant="caption" style={{ textAlign: 'center', fontSize: 14, lineHeight: 20, color: colors.lavInk }}>Brocco prépare ton carnet. Voici ce qui arrive.</AppText>
        </Card>
      </Appear>

      <Appear index={2}>
        <Card style={{ paddingVertical: 6 }}>
          {COMING.map(({ icon: Icon, tone, title, text }, i) => (
            <View key={title} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderColor: colors.line }}>
              <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: tones[tone].bg, alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={21} color={tones[tone].fg} strokeWidth={2.3} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="label" style={{ fontSize: 15.5 }}>{title}</AppText>
                <AppText variant="caption">{text}</AppText>
              </View>
            </View>
          ))}
        </Card>
      </Appear>

      <Appear index={3}>
        <Button label="Scanner en attendant" icon={ScanBarcode} onPress={() => router.navigate('/scan')} />
      </Appear>
    </Screen>
  );
}
