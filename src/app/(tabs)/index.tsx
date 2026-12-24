import { View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Check, Flame, Link2, ScanBarcode, ShoppingCart, User, type LucideIcon } from 'lucide-react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Appear, AppText, Button, Card, Chip, PressableScale, Screen } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { DailyQuiz } from '@/components/DailyQuiz';
import { ScanRow } from '@/components/ScanRow';
import { useAuth } from '@/lib/auth';
import { remaining, useCourses } from '@/lib/courses';
import { streakOf, useHabits, weekOf } from '@/lib/habits';
import { uniqueByProduct, useScans, useScanSync } from '@/lib/scans';
import { colors, fonts, radius, shadow, tones, type Tone } from '@/theme/theme';

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

function QuickAction({ label, sub, icon: Icon, tone, href }: { label: string; sub: string; icon: LucideIcon; tone: Tone; href: '/scan' | '/carnet' | '/courses' }) {
  return (
    <PressableScale onPress={() => router.navigate(href)} style={{ flex: 1, minHeight: 116, padding: 13, borderRadius: 26, justifyContent: 'space-between', backgroundColor: tones[tone].bg }}>
      <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={21} color={tones[tone].fg} strokeWidth={2.3} />
      </View>
      <View>
        <AppText variant="label" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 15 }}>{label}</AppText>
        <AppText variant="caption" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 12, color: tones[tone].fg }}>{sub}</AppText>
      </View>
    </PressableScale>
  );
}

export default function Home() {
  const { profile } = useAuth();
  const scans = useScans();
  const { days } = useHabits();
  useScanSync();
  const toBuy = remaining(useCourses());
  const now = new Date();
  const week = weekOf(days, now);
  const streak = streakOf(days, now);
  const activeToday = week.some((d) => d.today && d.active);
  const latest = uniqueByProduct(scans).slice(0, 3);
  const name = profile.first_name;
  const hello = now.getHours() >= 18 || now.getHours() < 5 ? 'Bonsoir' : 'Bonjour';

  return (
    <Screen>
      <Appear style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption">{DAYS[now.getDay()]} {now.getDate()} {MONTHS[now.getMonth()]}</AppText>
          <AppText variant="title" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 30, lineHeight: 38 }}>{name ? `${hello} ${name}` : `${hello}\u00A0!`}</AppText>
        </View>
        {streak > 0 ? (
          <Animated.View key={streak} entering={ZoomIn.springify()} accessible accessibilityLabel={`Série de ${plural(streak, 'jour')}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5, height: 40, paddingHorizontal: 13, borderRadius: 20, backgroundColor: colors.rose }}>
            <Flame size={17} color={colors.roseInk} strokeWidth={2.6} />
            <AppText variant="label" style={{ fontSize: 15.5, color: colors.roseInk }}>{streak}</AppText>
          </Animated.View>
        ) : null}
        <PressableScale accessibilityLabel="Ouvrir mon profil" onPress={() => router.navigate('/profil')}
          style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.lav, alignItems: 'center', justifyContent: 'center' }}>
          {name ? (
            <AppText style={{ fontFamily: fonts.black, fontSize: 18, lineHeight: 24, color: colors.lavInk }}>{name.charAt(0).toUpperCase()}</AppText>
          ) : (
            <User size={21} color={colors.lavInk} strokeWidth={2.4} />
          )}
        </PressableScale>
      </Appear>

      <Appear index={1}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: radius.xl, paddingVertical: 18 }}>
          <Brocco mood={activeToday ? 'happy' : 'wave'} size={84} label="Brocco" playful />
          <View style={{ flex: 1, gap: 12 }}>
            <AppText variant="label" style={{ fontSize: 15.5, lineHeight: 21 }}>
              {streak === 0
                ? 'Un scan ou un défi, et ta série démarre\u00A0!'
                : !activeToday
                  ? 'Content de te revoir\u00A0! Le défi du jour t’attend.'
                  : streak === 1
                    ? 'C’est lancé\u00A0! Reviens demain, je garde ta place.'
                    : `${streak} jours actifs. Un jour manqué ne casse pas ta série.`}
            </AppText>
            <View accessible accessibilityLabel={`${plural(week.filter((d) => d.active).length, 'jour actif', 'jours actifs')} cette semaine`} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {week.map((d, i) => (
                <View key={i} style={{ alignItems: 'center', gap: 4 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.line, borderWidth: d.today ? 2 : 0, borderColor: colors.green }}>
                    {d.active ? (
                      <Animated.View entering={ZoomIn.delay(420 + i * 60).springify()} style={{ position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' }}>
                        <Check size={13} color={colors.white} strokeWidth={3.4} />
                      </Animated.View>
                    ) : null}
                  </View>
                  <AppText maxFontSizeMultiplier={1} style={{ fontSize: 11, lineHeight: 14, fontFamily: d.today ? fonts.black : fonts.bold, color: d.today ? colors.green : colors.muted }}>{d.letter}</AppText>
                </View>
              ))}
            </View>
          </View>
        </Card>
      </Appear>

      <Appear index={2}><DailyQuiz /></Appear>

      <Appear index={3} style={{ flexDirection: 'row', gap: 10 }}>
        <QuickAction label="Scanner" sub="Vegan ou pas" icon={ScanBarcode} tone="butter" href="/scan" />
        <QuickAction label="Courses" sub={toBuy ? plural(toBuy, 'article') : 'Ta liste'} icon={ShoppingCart} tone="matcha" href="/courses" />
        <QuickAction label="Importer" sub="Bientôt" icon={Link2} tone="lav" href="/carnet" />
      </Appear>

      <Appear index={4} style={{ gap: 12 }}>
        <AppText variant="h2">Derniers scans</AppText>
        {latest.length ? (
          <Card style={{ padding: 0, paddingVertical: 5 }}>
            {latest.map((s, i) => (
              <View key={s.id} style={i ? { borderTopWidth: 1, borderColor: colors.line } : undefined}>
                <ScanRow scan={s} />
              </View>
            ))}
          </Card>
        ) : (
          <Card style={{ gap: 14 }}>
            <AppText variant="caption" style={{ fontSize: 14, lineHeight: 20 }}>Prends un paquet dans ton placard et vise le code-barres. La réponse arrive en deux secondes.</AppText>
            <Button label="Faire mon premier scan" icon={ScanBarcode} onPress={() => router.navigate('/scan')} />
          </Card>
        )}
      </Appear>

      <Appear index={5} style={{ gap: 12 }}>
        <AppText variant="h2">Bientôt en cuisine</AppText>
        <View style={[{ borderRadius: radius.xl, backgroundColor: colors.surface }, shadow]}>
          <View style={{ height: 268, borderRadius: radius.xl, overflow: 'hidden' }}>
            <Image source={require('../../../assets/images/plats/bowl.jpg')} style={{ flex: 1 }} contentFit="cover" transition={250} accessibilityLabel="Un bowl de légumes, pois chiches et avocat" />
            <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14, borderRadius: radius.lg, backgroundColor: colors.bar, padding: 16, gap: 6 }}>
              <Chip label="En préparation" tone="butter" />
              <AppText variant="h2" style={{ fontSize: 18, lineHeight: 24 }}>Des recettes vegan pas chères</AppText>
              <AppText variant="caption">Prix par personne, protéines et liste de courses.</AppText>
            </View>
          </View>
        </View>
      </Appear>
    </Screen>
  );
}
