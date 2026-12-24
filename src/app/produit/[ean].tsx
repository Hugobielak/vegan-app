import { useEffect, useRef, useState, type ReactNode } from 'react';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import { ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronLeft, Info, Plus, RefreshCw, ScanBarcode, ShoppingCart, TriangleAlert } from 'lucide-react-native';
import { Appear, AppText, Button, Card, Chip, IconButton } from '@/components/ui';
import { Brocco, type BroccoMood } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { colors, radius, springs, tones, type Tone } from '@/theme/theme';
import { alternativeFor } from '@/lib/alternatives';
import { addItem, hasItem, useCourses } from '@/lib/courses';
import { haptics } from '@/lib/haptics';
import { analyzeVegan, fetchProduct, inSentence, productName, type IngredientStatus, type OffProduct, type VeganAnalysis } from '@/lib/openFoodFacts';
import { recordScan, VERDICT_TONE } from '@/lib/scans';
import type { ScanVerdict } from '@/lib/database.types';

type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'missing' }
  | { kind: 'ok'; product: OffProduct; analysis: VeganAnalysis };

const TITLE: Record<ScanVerdict, string> = {
  vegan: '100 % vegan\u00A0!',
  vegetarien: 'Végétarien, pas vegan',
  non_vegan: 'Pas vegan',
  inconnu: 'À vérifier',
};
const MOOD: Record<ScanVerdict, BroccoMood> = { vegan: 'joy', vegetarien: 'worried', non_vegan: 'worried', inconnu: 'wow' };
const INGREDIENT_TONE: Record<IngredientStatus, Tone> = { ok: 'surface', doute: 'lav', vegetarien: 'butter', non: 'rose' };

function subtitle(a: VeganAnalysis) {
  const n = a.ingredients.length;
  if (a.verdict === 'vegan') return a.certified || n === 0 ? (a.certified ? 'Porte un label vegan' : 'D’après Open Food Facts') : `Vérifié sur ${n} ingrédient${n > 1 ? 's' : ''}`;
  if (a.verdict !== 'inconnu' && a.culprits.length === 0) return 'D’après Open Food Facts';
  if (a.verdict === 'inconnu') return a.uncertain ? 'Pas assez d’infos sur ce produit' : 'Certains ingrédients peuvent être d’origine animale';
  return `${a.culprits.length || 1} ingrédient${a.culprits.length > 1 ? 's' : ''} d’origine animale`;
}

export default function Produit() {
  const { ean, nouveau } = useLocalSearchParams<{ ean: string; nouveau?: string }>();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const recorded = useRef(false);
  const courses = useCourses();

  useEffect(() => {
    const ctrl = new AbortController();
    fetchProduct(ean, ctrl.signal)
      .then((product) => {
        if (!product) return setState({ kind: 'missing' });
        const analysis = analyzeVegan(product);
        setState({ kind: 'ok', product, analysis });
        if (analysis.verdict === 'vegan') haptics.success();
        else haptics.warning();
        if (nouveau === '1' && !recorded.current) {
          recorded.current = true;
          recordScan(ean, productName(product), analysis.verdict);
        }
      })
      .catch(() => !ctrl.signal.aborted && setState({ kind: 'error' }));
    return () => ctrl.abort();
  }, [ean, nouveau, attempt]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/scan'));
  const tone: Tone = state.kind === 'ok' ? VERDICT_TONE[state.analysis.verdict] : 'surface';

  if (state.kind !== 'ok') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 12, paddingHorizontal: 20 }}>
        <IconButton icon={ChevronLeft} label="Retour" onPress={back} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 60 }}>
          <Brocco mood={state.kind === 'error' ? 'worried' : 'wow'} size={140} label="" playful />
          {state.kind === 'loading' ? <LoadingDots /> : null}
          <AppText variant="h2" style={{ textAlign: 'center' }}>
            {state.kind === 'loading' ? 'On vérifie les ingrédients…' : state.kind === 'missing' ? 'Produit introuvable' : 'Pas de connexion'}
          </AppText>
          <AppText variant="caption" style={{ textAlign: 'center' }}>
            {state.kind === 'loading'
              ? `Code ${ean}`
              : state.kind === 'missing'
                ? 'Ce produit n’est pas encore dans Open Food Facts. Regarde la liste des ingrédients sur l’emballage.'
                : 'Vérifie ta connexion Internet, puis réessaie.'}
          </AppText>
          {state.kind === 'error' ? (
            <Button label="Réessayer" icon={RefreshCw} onPress={() => { setState({ kind: 'loading' }); setAttempt((a) => a + 1); }} />
          ) : null}
          {state.kind === 'missing' ? <Button label="Scanner un autre produit" icon={ScanBarcode} onPress={back} /> : null}
        </View>
      </View>
    );
  }

  const { product, analysis } = state;
  const vegan = analysis.verdict === 'vegan';
  const name = productName(product);
  const listed = hasItem(courses, name);
  const swap = analysis.verdict === 'non_vegan' || analysis.verdict === 'vegetarien' ? alternativeFor(product) : null;
  const swapListed = !!swap && hasItem(courses, swap.item);
  const meta = [product.brands?.split(',')[0]?.trim(), product.quantity].filter(Boolean).join(' · ');
  const image = product.image_front_small_url || product.image_front_url;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 32, gap: 14 }}>
      <View style={{ backgroundColor: tones[tone].bg, paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 62, overflow: 'hidden',
        borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, alignItems: 'center', gap: 4 }}>
        <View style={{ position: 'absolute', width: 340, height: 340, borderRadius: 170, top: insets.top - 6, backgroundColor: colors.veilSoft }} />
        <View style={{ position: 'absolute', width: 230, height: 230, borderRadius: 115, top: insets.top + 49, backgroundColor: colors.veilSoft }} />
        <View style={{ alignSelf: 'stretch', zIndex: 1 }}>
          <IconButton icon={ChevronLeft} label="Retour" onPress={back} />
        </View>
        <Reveal shake={analysis.verdict === 'non_vegan'}>
          <Brocco mood={MOOD[analysis.verdict]} size={150} label="" playful />
        </Reveal>
        <Animated.View entering={FadeInDown.delay(160).springify().damping(13)} accessibilityLiveRegion="polite">
          <AppText variant="title" accessibilityRole="header" style={{ color: tones[tone].fg, fontSize: 32, lineHeight: 40, textAlign: 'center' }}>{TITLE[analysis.verdict]}</AppText>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(300)}>
          <AppText variant="label" style={{ color: tones[tone].fg, fontSize: 14.5, textAlign: 'center' }}>{subtitle(analysis)}</AppText>
        </Animated.View>
        {vegan ? <Confetti delay={180} /> : null}
      </View>

      <View style={{ paddingHorizontal: 20, gap: 14, marginTop: -40 }}>
        <Appear index={3}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 64, height: 64, borderRadius: radius.sm, backgroundColor: colors.butter, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <ScanBarcode size={26} color={colors.butterInk} />
            {image ? <Image source={image} style={{ position: 'absolute', width: 64, height: 64 }} contentFit="cover" transition={250} /> : null}
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <AppText variant="label" style={{ fontSize: 17 }} numberOfLines={2}>{name}</AppText>
            {meta ? <AppText variant="caption">{meta}</AppText> : null}
          </View>
        </Card>
        </Appear>

        {analysis.culprits.length > 0 ? (
          <Card tone="rose" style={{ flexDirection: 'row', gap: 10 }}>
            <TriangleAlert size={20} color={colors.roseInk} />
            <AppText variant="label" style={{ flex: 1, color: colors.roseInk }}>
              Contient : {analysis.culprits.map((c) => inSentence(c.name)).join(', ')}.
            </AppText>
          </Card>
        ) : null}

        {swap ? (
          <Appear index={4}>
            <Card tone="matcha" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="caption" style={{ color: colors.green }}>Essaie à la place</AppText>
                <AppText variant="label" style={{ fontSize: 17, lineHeight: 23 }}>{swap.item}</AppText>
                <AppText variant="caption">{swap.tip}</AppText>
              </View>
              <IconButton icon={swapListed ? Check : Plus} label={swapListed ? `${swap.item} : dans ta liste` : `Ajouter ${swap.item} aux courses`}
                bg={swapListed ? colors.green : colors.ink} color={colors.white} onPress={() => !swapListed && addItem(swap.item)} />
            </Card>
          </Appear>
        ) : null}

        {analysis.doubts.length > 0 ? (
          <Card tone="lav" style={{ flexDirection: 'row', gap: 10 }}>
            <Info size={20} color={colors.lavInk} />
            <AppText variant="caption" style={{ flex: 1, color: colors.lavInk, fontSize: 13.5 }}>
              Bon à savoir : {analysis.doubts.map((c) => inSentence(c.name)).join(', ')} {analysis.doubts.length > 1 ? 'peuvent' : 'peut'} être d’origine animale ou végétale. Le fabricant peut te le confirmer.
            </AppText>
          </Card>
        ) : null}

        <Appear index={5}>
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <AppText variant="h2" style={{ fontSize: 18 }}>Ingrédients</AppText>
            <AppText variant="caption" style={{ fontSize: 11.5 }}>Source : Open Food Facts</AppText>
          </View>
          {analysis.ingredients.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {analysis.ingredients.map((i, k) => (
                <Animated.View key={`${i.name}-${k}`} entering={ZoomIn.delay(380 + Math.min(k, 14) * 35).duration(220)} style={i.status === 'ok' ? { borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill } : undefined}>
                  <Chip label={i.name} tone={INGREDIENT_TONE[i.status]} />
                </Animated.View>
              ))}
            </View>
          ) : (
            <AppText variant="caption">
              {product.ingredients_text_fr || product.ingredients_text || 'Liste des ingrédients non renseignée.'}
            </AppText>
          )}
        </Card>
        </Appear>

        <Appear index={6} style={{ gap: 10 }}>
          <Button label="Scanner un autre produit" icon={ScanBarcode} onPress={back} />
          <Button label={listed ? 'Dans ta liste de courses' : 'Ajouter aux courses'} icon={listed ? Check : ShoppingCart} variant="secondary" disabled={listed} onPress={() => addItem(name)} />
        </Appear>
        <AppText variant="caption" style={{ textAlign: 'center', fontSize: 11 }}>
          Données Open Food Facts (licence ODbL). Vérifie toujours l’emballage en cas d’allergie.
        </AppText>
      </View>
    </ScrollView>
  );
}

/** Arrivée de Brocco : il surgit, et secoue la tête si le produit n'est pas vegan. */
function Reveal({ shake, children }: { shake: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(reduced ? 1 : 0.4);
  const turn = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    scale.set(withSpring(1, springs.pop));
    if (shake) turn.set(withDelay(380, withSequence(withTiming(-7, { duration: 90 }), withRepeat(withTiming(7, { duration: 130 }), 4, true), withTiming(0, { duration: 90 }))));
  }, [reduced, scale, shake, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }, { rotate: `${turn.get()}deg` }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function Dot({ delay }: { delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(delay, withRepeat(withTiming(1, { duration: 420, easing: Easing.inOut(Easing.quad) }), -1, true)));
  }, [delay, t]);
  const style = useAnimatedStyle(() => ({ opacity: 0.35 + t.get() * 0.65, transform: [{ translateY: -t.get() * 7 }] }));
  return <Animated.View style={[{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.green }, style]} />;
}

function LoadingDots() {
  return (
    <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 8 }}>
      {[0, 140, 280].map((d) => <Dot key={d} delay={d} />)}
    </View>
  );
}
