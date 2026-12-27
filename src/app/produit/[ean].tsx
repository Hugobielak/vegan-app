import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import Animated, { Easing, FadeInDown, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { View, type ViewStyle, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronLeft, Plus, RefreshCw, ScanBarcode, Share2, ShoppingCart } from 'lucide-react-native';
import { Appear, AppText, Button, Fold, IconButton, PressableScale } from '@/components/ui';
import { Brocco, type BroccoMood } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { Food3D } from '@/components/Food3D';
import { Seal } from '@/components/Object3D';
import { ShareSheet, StoryBrocco } from '@/components/ShareSheet';
import { PRINT, Print } from '@/components/Print';
import { RecipeCard } from '@/components/recettes/RecipeCard';
import { VerdictTitle } from '@/components/VerdictTitle';
import { Serve } from '@/components/Serve';
import { Sieve } from '@/components/Sieve';
import { Scene, SCENES, useSceneSize } from '@/components/Scene';
import { colors, fonts, springs, tones, type Tone } from '@/theme/theme';
import { alternativeFor } from '@/lib/alternatives';
import { addItem, hasItem, useCourses } from '@/lib/courses';
import { haptics } from '@/lib/haptics';
import { analyzeVegan, fetchProduct, inSentence, productName, type OffProduct } from '@/lib/openFoodFacts';
import { listLabel, productLabel } from '@/lib/label';
import type { IngredientStatus, VeganAnalysis } from '@/lib/verdict';
import { originLabel } from '@/lib/origins';
import { recipesWith } from '@/lib/pairings';
import { usePremium } from '@/lib/premium';
import { timesCooked, useCarnet } from '@/lib/recipes';
import { recordScan } from '@/lib/scans';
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
const INGREDIENT_TONE: Record<IngredientStatus, Tone> = { ok: 'surface', note: 'surface', doute: 'lav', vegetarien: 'butter', non: 'rose' };

/** « 100 % vegan » est réservé aux listes sans aucune inconnue ; avec un arôme non précisé, on dit simplement « Vegan ». */
const headline = (a: VeganAnalysis) => (a.verdict === 'vegan' && a.note === 'aromes' ? 'Vegan' : TITLE[a.verdict]);

function subtitle(a: VeganAnalysis) {
  if (a.verdict === 'vegan') return a.certified ? 'Porte un label vegan' : a.uncertain ? 'Rien d’animal dans ce type de produit' : 'Aucun ingrédient animal dans la liste';
  if (a.verdict === 'inconnu') return a.uncertain ? 'Sa liste d’ingrédients n’est pas renseignée' : '';
  if (a.culprits.length === 0) return 'D’après Open Food Facts';
  return `${a.culprits.length} ingrédient${a.culprits.length > 1 ? 's' : ''} d’origine animale`;
}

const ALLERGENS: Record<string, string> = { 'en:milk': 'du lait', 'en:eggs': 'de l’œuf', 'en:fish': 'du poisson', 'en:crustaceans': 'des crustacés', 'en:molluscs': 'des mollusques' };

/** Ce qu'il faut regarder sur le paquet, en une phrase. */
function whatToCheck(a: VeganAnalysis, allergens: string[] = []) {
  if (a.uncertain) return 'Lis la liste sur le paquet, ou cherche un logo vegan.';
  const names = [...new Set(a.doubts.map((d) => inSentence(d.name)))];
  if (a.unreadable && !names.length) return 'Une partie de la liste ne se lit pas dans la fiche. Regarde les ingrédients sur le paquet.';
  if (!names.length) {
    const found = Object.keys(ALLERGENS).filter((t) => allergens.includes(t)).map((t) => ALLERGENS[t]);
    return `La fiche signale ${found.join(', ').replace(/, ([^,]*)$/, ' et $1') || 'un produit animal'} parmi les allergènes, mais pas dans la liste. Regarde le paquet.`;
  }
  if (names.length === 1 && /^vitamine d/i.test(names[0])) return 'Un seul doute\u00A0: la vitamine D. Elle vient souvent de la laine de mouton, et le paquet ne le dit pas toujours.';
  const list = names.length > 3 ? `${names.slice(0, 2).join(', ')} et ${names.length - 2} autres` : names.join(', ').replace(/, ([^,]*)$/, ' et $1');
  return `Un seul doute\u00A0: ${list}. Cherche «\u00A0origine végétale\u00A0» ou un logo vegan sur le paquet.`.replace('Un seul doute', names.length > 1 ? 'À regarder' : 'Un seul doute');
}

const NOTES = {
  aromes: 'L’origine exacte des arômes n’est pas écrite sur l’emballage. En cas de doute, le fabricant peut te répondre.',
  sucre: 'Certains sucres étaient filtrés au charbon d’os. D’après des professionnels interrogés en 2023, ce n’est plus le cas en Europe.',
};

export default function Produit() {
  const { ean, nouveau } = useLocalSearchParams<{ ean: string; nouveau?: string }>();
  const scene = useSceneSize();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const recorded = useRef(false);
  // Un nouveau scan a droit à sa révélation ; un produit rouvert s'affiche tout de suite.
  const reduced = useReducedMotion();
  const [serving, setServing] = useState(nouveau === '1' && !reduced);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchProduct(ean, ctrl.signal)
      .then((product) => {
        if (!product) {
          setServing(false);
          return setState({ kind: 'missing' });
        }
        const analysis = analyzeVegan(product);
        setState({ kind: 'ok', product, analysis });
        // Un nouveau scan vibre quand le sceau tombe, dans Serve.
        if (nouveau !== '1' || reduced) (analysis.verdict === 'vegan' ? haptics.success : haptics.warning)();
        if (nouveau === '1' && !recorded.current) {
          recorded.current = true;
          recordScan(ean, productName(product), analysis.verdict);
        }
      })
      .catch(() => {
        if (ctrl.signal.aborted) return;
        setServing(false);
        setState({ kind: 'error' });
      });
    return () => ctrl.abort();
  }, [ean, nouveau, attempt, reduced]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/scan'));

  const ok = state.kind === 'ok' ? state : null;
  const place = layout(scene, !!(ok && photoOf(ok.product)));
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {state.kind === 'ok' ? <Fiche product={state.product} analysis={state.analysis} fresh={nouveau === '1' && !reduced} serving={serving} onBack={back} /> : serving ? null : <Waiting ean={ean} kind={state.kind} onBack={back} onRetry={() => { setState({ kind: 'loading' }); setAttempt((n) => n + 1); }} />}
      {serving ? (
        <Serve served={ok && { verdict: ok.analysis.verdict, title: headline(ok.analysis), name: productName(ok.product), image: photoOf(ok.product) }}
          print={place.print} seal={place.seal} onBack={back} onDone={() => setServing(false)} />
      ) : null}
    </View>
  );
}

const photoOf = (p: OffProduct) => p.image_front_url || p.image_front_small_url;

/** Place de chaque chose sur le podium, partagée par la fiche et par la révélation (centres). */
function layout(scene: ReturnType<typeof useSceneSize>, image: boolean) {
  const floor = scene.at(0.5, 0.775);
  return {
    floor,
    print: { x: floor.x - PRINT.width / 2 + 30, y: floor.y - PRINT.height / 2 + 4 },
    seal: image ? { x: floor.x - 110, y: floor.y - 170, size: 104 } : { x: floor.x - 94, y: floor.y - 176, size: 112 },
  };
}

function Waiting({ ean, kind, onBack, onRetry }: { ean: string; kind: 'loading' | 'missing' | 'error'; onBack: () => void; onRetry: () => void }) {
  const insets = useSafeAreaInsets();
  const scene = useSceneSize();
  const still = useSharedValue(0);
  // Même décor et même place que le verdict : la fiche se remplit sans changer d'écran.
  const floor = scene.at(0.5, 0.775);
  const copy = {
    loading: { title: 'On regarde…', text: 'Lecture de la liste des ingrédients.' },
    missing: { title: 'Produit inconnu', text: `Le code ${ean} n’est pas encore dans Open Food Facts. Regarde la liste d’ingrédients sur l’emballage.` },
    error: { title: 'Pas de réponse', text: 'La base des produits ne répond pas. Vérifie ta connexion, puis réessaie dans un instant.' },
  }[kind];
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Scene name="inconnu" scroll={still}>
        <View style={{ position: 'absolute', left: floor.x - 98, top: floor.y + 6 - 196 * 1.2 * 0.94 }}>
          <Brocco mood={kind === 'loading' || kind === 'missing' ? 'wow' : 'worried'} size={196} label="" />
        </View>
      </Scene>
      <View style={{ flex: 1, marginTop: -34, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: colors.bg, paddingHorizontal: 22, paddingTop: 28, gap: 10 }}>
        <AppText variant="display" accessibilityRole="header" accessibilityLiveRegion="polite" adjustsFontSizeToFit numberOfLines={1}>{copy.title}</AppText>
        <AppText style={{ color: colors.muted }}>{copy.text}</AppText>
        {kind === 'loading' ? <LoadingDots /> : (
          <Button style={{ marginTop: 18 }} label={kind === 'error' ? 'Réessayer' : 'Scanner un autre produit'} icon={kind === 'error' ? RefreshCw : ScanBarcode}
            onPress={kind === 'error' ? onRetry : onBack} />
        )}
      </View>
      <View style={{ position: 'absolute', top: insets.top + 10, left: 18 }}><IconButton icon={ChevronLeft} label="Retour" onPress={onBack} /></View>
    </View>
  );
}

function Fiche({ product, analysis, fresh, serving, onBack }: { product: OffProduct; analysis: VeganAnalysis; /** Nouveau scan : la révélation a déjà tout amené en place. */ fresh: boolean; serving: boolean; onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const scene = useSceneSize();
  const courses = useCourses();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => scroll.set(e.contentOffset.y));
  const { width } = useWindowDimensions();
  const { verdict } = analysis;
  const vegan = verdict === 'vegan';
  const name = productName(product);
  const banned = verdict === 'non_vegan' || verdict === 'vegetarien';
  const listed = hasItem(courses, name);
  const swap = banned ? alternativeFor(product, analysis.culprits.map((c) => c.name)) : null;
  const swapListed = !!swap && hasItem(courses, swap.item);
  const meta = [productLabel(product.brands?.split(',')[0]), product.quantity?.replace(/\s*[e℮]$/, '')].filter(Boolean).join(' · ');
  const image = photoOf(product);
  const carnet = useCarnet();
  const { opens } = usePremium();
  // Un produit écarté sans remplaçant ne donne pas d'idée de recette : « Avec ça, tu cuisines » n'aurait pas de sens.
  const cook = banned && !swap ? null : recipesWith(carnet, swap ? null : product, swap?.item ?? name);
  // Le titre ne prend la couleur que si la nouvelle est tranchée.
  const ink = vegan ? colors.green : verdict === 'non_vegan' ? colors.roseInk : colors.ink;
  // Le dessus du podium, dans le décor.
  const { floor, print, seal } = layout(scene, !!image);
  const mascot = image ? 138 : 196;
  const [sharing, setSharing] = useState(false);
  // Le tri des ingrédients se joue quand on ouvre la liste, pas avant.
  const [opened, setOpened] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>
        <Scene name={verdict} scroll={scroll}>
          {image && !serving ? (
            <View style={{ position: 'absolute', left: print.x - PRINT.width / 2, top: print.y - PRINT.height / 2 }}>
              <Print uri={image} label={name} still={fresh} />
            </View>
          ) : null}
          <View style={{ position: 'absolute', left: image ? floor.x + 14 : floor.x - mascot / 2, top: floor.y + (image ? 14 : 6) - mascot * 1.2 * 0.94 }}>
            <Reveal shake={verdict === 'non_vegan'}><Brocco mood={MOOD[verdict]} size={mascot} label="" playful /></Reveal>
          </View>
          {serving ? null : <Stamp verdict={verdict} still={fresh} style={{ position: 'absolute', left: seal.x - seal.size / 2, top: seal.y - seal.size / 2 }} size={seal.size} />}
          {vegan && !fresh ? <Confetti delay={420} /> : null}
        </Scene>

        <View style={{ marginTop: -34, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: colors.bg, paddingHorizontal: 22, paddingTop: 28, gap: 24 }}>
          <View accessibilityLiveRegion="polite">
            <Animated.View entering={fresh ? undefined : FadeInDown.delay(180).duration(420)}>
              <VerdictTitle title={headline(analysis)} size={60} width={width - 44} color={ink} />
            </Animated.View>
            <Animated.View entering={fresh ? undefined : FadeInDown.delay(260).duration(420)} style={{ marginTop: 14 }}>
              <AppText variant="h2" style={{ fontSize: 19, lineHeight: 25 }}>{name}</AppText>
              <AppText style={{ color: colors.muted }}>{analysis.culprits.length ? meta : [meta, subtitle(analysis)].filter(Boolean).join('. ')}</AppText>
            </Animated.View>
          </View>

          {verdict === 'inconnu' ? (
            <Appear index={5} style={{ borderRadius: 28, backgroundColor: colors.lav, padding: 20 }}>
              <AppText style={{ fontFamily: fonts.bold, fontSize: 16.5, lineHeight: 24 }}>{whatToCheck(analysis, product.allergens_tags)}</AppText>
            </Appear>
          ) : null}

          {analysis.culprits.length > 0 ? (
            <Appear index={5} style={{ gap: 2 }}>
              {analysis.culprits.map((c, k) => (
                <View key={`${c.name}-${k}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: k === analysis.culprits.length - 1 ? 1 : 0, borderColor: colors.hairline }}>
                  <AppText variant="h2" style={{ flex: 1, fontSize: 17, lineHeight: 23 }}>{c.name}</AppText>
                  <AppText variant="label" style={{ color: c.status === 'non' ? colors.roseInk : colors.butterInk }}>{originLabel(c.name)}</AppText>
                </View>
              ))}
            </Appear>
          ) : null}

          {swap ? (
            <Appear index={6}>
              <View style={[{ borderRadius: 28, backgroundColor: colors.greenBg, padding: 20, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }]}>
                <View style={{ flex: 1, gap: 3 }}>
                  <AppText variant="label" style={{ color: colors.laser }}>À la place</AppText>
                  <AppText variant="title" style={{ fontSize: 22, lineHeight: 27, color: colors.white }}>{swap.item}</AppText>
                  <AppText variant="caption" style={{ color: colors.white, opacity: 0.86, marginTop: 4 }}>{swap.tip}</AppText>
                </View>
                <PressableScale accessibilityLabel={swapListed ? `${swap.item} : dans ta liste` : `Ajouter ${swap.item} aux courses`} scaleTo={0.88} onPress={() => !swapListed && addItem(swap.item)}
                  style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: swapListed ? colors.laser : colors.white, alignItems: 'center', justifyContent: 'center' }}>
                  {swapListed ? <Check size={25} color={colors.onStrong} strokeWidth={3} /> : <Plus size={25} color={colors.onStrong} strokeWidth={3} />}
                </PressableScale>
              </View>
            </Appear>
          ) : null}

          <Appear index={7} style={{ gap: 6 }}>
            <Fold title={analysis.ingredients.length > 1 ? `Voir les ${analysis.ingredients.length} ingrédients` : 'Voir le détail'} onOpen={() => setOpened(true)}>
              <View style={{ gap: 12, paddingTop: 4, paddingBottom: 14 }}>
                {analysis.ingredients.length > 1 ? <Sieve ingredients={vegan ? analysis.ingredients.map((i) => ({ ...i, status: 'ok' })) : analysis.ingredients} play={opened} /> : null}
                <Ingredients analysis={analysis} fallback={listLabel(product.ingredients_text_fr || product.ingredients_text)} />
                {analysis.note ? <AppText variant="caption" style={{ fontSize: 13.5, lineHeight: 20 }}>{NOTES[analysis.note]}</AppText> : null}
              </View>
            </Fold>
            <AppText variant="caption" style={{ fontSize: 11.5, lineHeight: 16, color: colors.faint }}>Données Open Food Facts (licence ODbL). En cas d’allergie, vérifie toujours l’emballage.</AppText>
          </Appear>

          {cook ? (
            <Appear index={8} style={{ gap: 16 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <AppText variant="h2" accessibilityRole="header" style={{ flex: 1, fontSize: 23, lineHeight: 29, letterSpacing: -0.7 }}>{swap ? 'Et avec, tu cuisines' : 'Avec ça, tu cuisines'}</AppText>
                <Food3D id={cook.food} size={52} />
              </View>
              <View style={{ flexDirection: 'row', gap: 16 }}>
                {cook.recipes.map((r) => <View key={r.id} style={{ flex: 1 }}><RecipeCard locked={!opens(r)} recipe={r} saved={carnet.saved.includes(r.id)} cooked={timesCooked(carnet, r.id)} /></View>)}
              </View>
            </Appear>
          ) : null}
        </View>
      </Animated.ScrollView>

      <View style={{ position: 'absolute', top: insets.top + 10, left: 18 }}><IconButton icon={ChevronLeft} label="Retour" onPress={onBack} /></View>
      <View style={{ position: 'absolute', top: insets.top + 10, right: 18 }}><IconButton icon={Share2} label="Partager ce verdict" onPress={() => setSharing(true)} /></View>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingTop: 14, paddingBottom: Math.max(insets.bottom, 16), backgroundColor: colors.bg, borderTopWidth: 1, borderColor: colors.hairline }}>
        <Button label="Scanner un autre" icon={ScanBarcode} onPress={onBack} style={{ flex: 1 }} />
        <PressableScale accessibilityLabel={listed ? 'Dans ta liste de courses' : 'Ajouter ce produit aux courses'} onPress={() => !listed && addItem(name)}
          style={{ width: 58, height: 58, borderRadius: 21, backgroundColor: listed ? colors.matcha : colors.surface, borderWidth: 1.5, borderColor: listed ? colors.matcha : colors.line, alignItems: 'center', justifyContent: 'center' }}>
          {listed ? <Check size={23} color={colors.green} strokeWidth={2.8} /> : <ShoppingCart size={22} color={colors.ink} strokeWidth={2.3} />}
        </PressableScale>
      </View>


      <ShareSheet visible={sharing} onClose={() => setSharing(false)} title="Partager le verdict" scene={SCENES[verdict]} ink={ink} headline={headline(analysis)} name={name}>
        {image ? <View style={{ position: 'absolute', left: 26, top: 196 }}><Print uri={image} label={name} /></View> : null}
        <View style={{ position: 'absolute', left: image ? 4 : 34, top: image ? 168 : 180, transform: [{ rotate: '-10deg' }] }}><Seal verdict={verdict} size={84} /></View>
        <StoryBrocco mood={MOOD[verdict] === 'joy' ? 'joy' : MOOD[verdict] === 'wow' ? 'wow' : 'worried'} left={image ? 156 : 60} size={image ? 104 : 150} />
      </ShareSheet>
    </View>
  );
}

/** Le sceau du verdict arrive de haut et s'écrase sur la photo, comme un coup de tampon. */
function Stamp({ verdict, size, still, style }: { verdict: ScanVerdict; size: number; still: boolean; style: ViewStyle }) {
  const reduced = useReducedMotion() || still;
  const t = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) t.set(withDelay(360, withSpring(1, { damping: 13, stiffness: 260, mass: 0.8 })));
  }, [reduced, t]);
  const move = useAnimatedStyle(() => ({ opacity: Math.min(1, t.get() * 3), transform: [{ scale: 2.3 - t.get() * 1.3 }, { rotate: `${-34 + t.get() * 24}deg` }] }));
  return <Animated.View style={[style, move]}><Seal verdict={verdict} size={size} /></Animated.View>;
}

const Mark = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <AppText style={{ fontSize: 15, lineHeight: 26, color: tones[tone].fg, backgroundColor: tones[tone].bg }}>{'\u00A0'}{children}{'\u00A0'}</AppText>
);

/** La liste d'ingrédients se lit comme sur l'emballage, avec les mots importants surlignés. */
function Ingredients({ analysis, fallback }: { analysis: VeganAnalysis; fallback?: string }) {
  const list = analysis.ingredients;
  if (!list.length) return <AppText style={{ lineHeight: 24, color: colors.muted }}>{fallback || (analysis.unreadable ? 'Liste écrite dans une autre langue, ou illisible.' : 'Liste des ingrédients non renseignée.')}</AppText>;
  return (
    <AppText style={{ fontSize: 15.5, lineHeight: 28 }}>
      {list.map((i, k) => (
        <Fragment key={`${i.name}-${k}`}>
          {i.status === 'ok' || (i.status === 'doute' && analysis.verdict === 'vegan') ? (k ? inSentence(i.name) : i.name) : <Mark tone={INGREDIENT_TONE[i.status]}>{k ? inSentence(i.name) : i.name}</Mark>}
          {k < list.length - 1 ? ', ' : '.'}
        </Fragment>
      ))}
    </AppText>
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
  return <Animated.View style={[{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.greenBg }, style]} />;
}

function LoadingDots() {
  return (
    <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 8 }}>
      {[0, 140, 280].map((d) => <Dot key={d} delay={d} />)}
    </View>
  );
}
