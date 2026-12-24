import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, Check, Clock as ClockIcon, Share2, ShoppingCart } from 'lucide-react-native';
import Animated, { Easing, FadeIn, FadeInDown, interpolate, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { AppText, Button, IconButton, PressableScale } from '@/components/ui';
import { Food3D, type FoodId } from '@/components/Food3D';
import { PhotoShade } from '@/components/PhotoShade';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { SCENES } from '@/components/Scene';
import { ShareSheet } from '@/components/ShareSheet';
import { useAuth } from '@/lib/auth';
import { addFromRecipe } from '@/lib/courses';
import { haptics } from '@/lib/haptics';
import type { Mix } from '@/lib/melange';
import { scale, type Ingredient } from '@/lib/quantities';
import { duration, euros } from '@/lib/recipes';
import { colors, lift, radius } from '@/theme/theme';
import type { Stage } from './stage';

const GAP = 14;
/** Place gardée sous les photos pour leur ombre. */
const SHADOW = 40;
const lower = (list: Ingredient[]) => list.map((i, n) => (n ? i.name.charAt(0).toLowerCase() + i.name.slice(1) : i.name)).join(', ');

type Props = { mixes: Mix[]; stage: Stage; top: number; bottom: number; still: boolean };

/** Les recettes sortent de la marmite. La première part de l'ouverture et vient se poser à sa place. */
export function Results({ mixes, stage, top, bottom, still }: Props) {
  const { width, height } = useWindowDimensions();
  const { profile } = useAuth();
  const [at, setAt] = useState(0);
  const [added, setAdded] = useState<string[]>([]);
  const [sharing, setSharing] = useState(false);
  const x = useSharedValue(0);
  const birth = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    birth.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.poly(4)) }));
  }, [birth]);

  const cardW = Math.min(width - 84, 340);
  const step = cardW + GAP;
  const cardH = Math.min(cardW * 1.32, height - top - bottom - 262);
  const onScroll = useAnimatedScrollHandler((e) => x.set(e.contentOffset.x));
  const show = (next: number) => {
    haptics.select();
    setAt(next);
  };
  // Le texte change dès que la photo passe la moitié.
  const last = mixes.length - 1;
  useAnimatedReaction(
    () => Math.min(last, Math.max(0, Math.round(x.get() / step))),
    (next, before) => {
      if (before !== null && next !== before) scheduleOnRN(show, next);
    },
  );
  const current = mixes[at];
  const { recipe, missing, cupboard } = current;
  const inCart = added.includes(recipe.id);

  function shop() {
    const servings = profile && profile.household_size > 1 && !recipe.tags.includes('sucre') ? profile.household_size : recipe.servings;
    addFromRecipe(recipe.id, missing.map((i) => scale(i, servings / recipe.servings)));
    setAdded((a) => [...a, recipe.id]);
    haptics.success();
  }

  return (
    <View style={{ position: 'absolute', top, left: 0, right: 0, bottom: 0 }}>
      <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={step} decelerationRate="fast" onScroll={onScroll} scrollEventThrottle={16}
        style={{ flexGrow: 0, marginBottom: -SHADOW }} contentContainerStyle={{ paddingHorizontal: (width - cardW) / 2, paddingTop: 48, paddingBottom: SHADOW, gap: GAP }}>
        {mixes.map((m, i) => (
          <MixCard key={m.recipe.id} mix={m} index={i} width={cardW} height={cardH} step={step} x={x} birth={birth} fromY={stage.mouth - top - 48 - cardH / 2} />
        ))}
      </Animated.ScrollView>

      <Animated.View entering={FadeInDown.delay(still ? 0 : 420).duration(420)} style={{ flex: 1, paddingHorizontal: 24, paddingTop: 20, paddingBottom: bottom, justifyContent: 'space-between' }}>
        <Animated.View key={recipe.id} entering={FadeIn.duration(260)} style={{ gap: 5 }}>
          <AppText variant="h2" accessibilityLiveRegion="polite" style={{ fontSize: 24, lineHeight: 30, letterSpacing: -0.7, color: missing.length ? colors.ink : colors.green }}>
            {missing.length ? `Il te manque ${missing.length} ${missing.length > 1 ? 'choses' : 'chose'}` : 'Tu as tout\u00A0!'}
          </AppText>
          {missing.length ? <AppText numberOfLines={2}>{lower(missing)}</AppText> : null}
          {cupboard.length ? <AppText variant="caption" numberOfLines={missing.length ? 1 : 2}>Dans le placard : {lower(cupboard).toLowerCase()}</AppText> : null}
        </Animated.View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {missing.length ? (
            <Button label={inCart ? 'Dans ta liste' : 'Ajouter aux courses'} icon={inCart ? Check : ShoppingCart} disabled={inCart} haptic={false} onPress={shop} style={{ flex: 1 }} />
          ) : <Button label="Voir la recette" onPress={() => router.push({ pathname: '/recette/[id]', params: { id: recipe.id } })} style={{ flex: 1 }} />}
          <IconButton icon={Share2} label="Partager ce mélange" onPress={() => setSharing(true)} />
        </View>
      </Animated.View>

      <ShareSheet visible={sharing} onClose={() => setSharing(false)} title="Partager mon mélange" signature="Mélangé avec Brocco" scene={SCENES.melange} ink={colors.ink}
        headline={'Mon frigo a\ndit oui'} name={recipe.title}>
        <Story mix={current} />
      </ShareSheet>
    </View>
  );
}

function Story({ mix }: { mix: Mix }) {
  return (
    <>
      <View style={[{ position: 'absolute', left: 48, top: 196, width: 174, height: 208, borderRadius: 26, backgroundColor: colors.white, padding: 6, transform: [{ rotate: '-3deg' }] }, lift]}>
        <RecipePhoto recipe={mix.recipe} style={{ flex: 1, borderRadius: 21 }} />
      </View>
      <View style={{ position: 'absolute', left: 14, right: 14, top: 372, flexDirection: 'row', justifyContent: 'center' }}>
        {mix.used.slice(0, 5).map((id) => <Food3D key={id} id={id} size={54} />)}
      </View>
    </>
  );
}

type CardProps = { mix: Mix; index: number; width: number; height: number; step: number; x: SharedValue<number>; birth: SharedValue<number>; fromY: number };

function MixCard({ mix, index, width, height, step, x, birth, fromY }: CardProps) {
  const { recipe, used } = mix;
  const style = useAnimatedStyle(() => {
    const b = birth.get();
    const away = Math.min(1, Math.abs(x.get() / step - index));
    const rest = 1 - away * 0.07;
    if (index) return { opacity: interpolate(b, [0.6, 1], [0, 1], 'clamp'), transform: [{ translateX: (1 - b) * 120 }, { scale: rest }] };
    return {
      opacity: Math.min(1, b * 8),
      transform: [{ translateY: (1 - b) * fromY - Math.sin(b * Math.PI) * 40 }, { rotate: `${(1 - b) * -16}deg` }, { scale: (0.1 + b * 0.9) * rest }],
    };
  });
  const seat = Math.min(58, (width - 24) / Math.max(1, used.length) + 6);
  const facts = [recipe.price !== null ? `${euros(recipe.price)} / pers.` : null, recipe.protein !== null ? `${Math.round(recipe.protein)}\u00A0g de protéines` : null].filter(Boolean).join('  ·  ');
  return (
    <Animated.View style={[{ width, height }, style]}>
      <PressableScale accessibilityLabel={`Voir ${recipe.title}`} scaleTo={0.98} onPress={() => router.push({ pathname: '/recette/[id]', params: { id: recipe.id } })}
        style={[{ flex: 1, borderRadius: radius.xl, backgroundColor: colors.photoShade }, lift]}>
        <View style={{ flex: 1, borderRadius: radius.xl, overflow: 'hidden' }}>
          <RecipePhoto recipe={recipe} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} iconSize={80} />
          <PhotoShade />
          <View style={{ position: 'absolute', left: 20, right: 18, bottom: 20, flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
            <View style={{ flex: 1, gap: 6 }}>
              {recipe.minutes ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <ClockIcon size={14} color={colors.white} strokeWidth={2.6} />
                  <AppText variant="label" style={{ color: colors.white }}>{duration(recipe.minutes)}</AppText>
                </View>
              ) : null}
              <AppText variant="title" numberOfLines={3} style={{ fontSize: 26, lineHeight: 30, letterSpacing: -0.9, color: colors.white }}>{recipe.title}</AppText>
              {facts ? <AppText variant="caption" numberOfLines={1} style={{ color: colors.white, opacity: 0.84 }}>{facts}</AppText> : null}
            </View>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
              <ArrowRight size={21} color={colors.ink} strokeWidth={2.6} />
            </View>
          </View>
        </View>
      </PressableScale>
      {/* Les aliments utilisés viennent s'asseoir sur le bord de la photo. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 12, right: 12, top: -seat * 0.72, flexDirection: 'row', justifyContent: 'center' }}>
        {used.map((id, i) => <Seated key={id} id={id} size={seat} order={i} late={index === 0} />)}
      </View>
    </Animated.View>
  );
}

function Seated({ id, size, order, late }: { id: FoodId; size: number; order: number; late: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay((late ? 620 : 700) + order * 90, withSpring(1, { damping: 9, stiffness: 170, mass: 0.7 })));
  }, [late, order, t]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, t.get() * 4), transform: [{ translateY: (1 - t.get()) * -70 }, { scale: 0.5 + t.get() * 0.5 }, { rotate: `${(order % 2 ? 5 : -5) * t.get()}deg` }] }));
  return <Animated.View style={[{ width: size - 6, alignItems: 'center' }, style]}><Food3D id={id} size={size} /></Animated.View>;
}
