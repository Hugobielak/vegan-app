import { useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, Clock } from 'lucide-react-native';
import Animated, { Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { AppText, PressableScale } from '@/components/ui';
import { PhotoShade } from '@/components/PhotoShade';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { duration, euros, type Recipe } from '@/lib/recipes';
import { colors, lift, radius } from '@/theme/theme';

const GAP = 12;
const EDGE = 20;
/** Ce qui dépasse de la carte suivante, pour donner envie de glisser. */
const PEEK = 26;

/** Quelques idées à faire glisser. La photo bouge moins vite que sa carte, comme derrière une fenêtre. */
export function IdeaPager({ recipes, resumeId }: { recipes: Recipe[]; resumeId?: string }) {
  const { width } = useWindowDimensions();
  const card = width - EDGE * 2 - PEEK;
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => x.set(e.contentOffset.x));
  return (
    <Animated.ScrollView horizontal onScroll={onScroll} scrollEventThrottle={16} showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={card + GAP} disableIntervalMomentum
      style={{ marginHorizontal: -EDGE }} contentContainerStyle={{ paddingHorizontal: EDGE, paddingBottom: 26, gap: GAP }}>
      {recipes.map((r, i) => <IdeaCard key={r.id} recipe={r} resume={r.id === resumeId} index={i} width={card} x={x} />)}
    </Animated.ScrollView>
  );
}

function IdeaCard({ recipe, resume, index, width, x }: { recipe: Recipe; resume: boolean; index: number; width: number; x: SharedValue<number> }) {
  const reduced = useReducedMotion();
  const extra = width * 0.16;
  // De -1 (carte partie à gauche) à 1 (carte qui arrive de droite).
  const photo = useAnimatedStyle(() => {
    const at = reduced ? 0 : interpolate(index - x.get() / (width + GAP), [-1, 1], [-1, 1], Extrapolation.CLAMP);
    return { transform: [{ translateX: -at * extra }] };
  });
  const text = useAnimatedStyle(() => {
    const at = Math.abs(index - x.get() / (width + GAP));
    return { opacity: interpolate(at, [0, 0.8], [1, 0.25], Extrapolation.CLAMP) };
  });
  const facts = [recipe.price !== null ? `${euros(recipe.price)} / pers.` : null, recipe.protein !== null ? `${Math.round(recipe.protein)}\u00A0g de protéines` : null].filter(Boolean).join('  ·  ');
  return (
    <PressableScale accessibilityLabel={`${resume ? 'Reprendre' : 'Voir'} ${recipe.title}`} scaleTo={0.98}
      onPress={() => router.push({ pathname: resume ? '/cuisine/[id]' : '/recette/[id]', params: { id: recipe.id } })}
      style={[{ width, height: 396, borderRadius: radius.xl, backgroundColor: colors.photoShade }, lift]}>
      <View style={{ flex: 1, borderRadius: radius.xl, overflow: 'hidden' }}>
        <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: -extra, right: -extra }, photo]}>
          <RecipePhoto recipe={recipe} style={{ flex: 1 }} iconSize={90} />
        </Animated.View>
        <PhotoShade />
        {recipe.minutes ? (
          <View style={{ position: 'absolute', top: 18, left: 18, flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 13, borderRadius: 18, backgroundColor: colors.bar }}>
            <Clock size={15} color={colors.ink} strokeWidth={2.6} />
            <AppText variant="label">{duration(recipe.minutes)}</AppText>
          </View>
        ) : null}
        <Animated.View style={[{ position: 'absolute', left: 22, right: 18, bottom: 22, flexDirection: 'row', alignItems: 'flex-end', gap: 14 }, text]}>
          <View style={{ flex: 1, gap: 7 }}>
            <AppText variant="title" numberOfLines={3} style={{ fontSize: 29, lineHeight: 33, letterSpacing: -1, color: colors.white }}>{recipe.title}</AppText>
            {facts ? <AppText variant="label" numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.white, opacity: 0.84 }}>{facts}</AppText> : null}
          </View>
          <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
            <ArrowRight size={23} color={colors.ink} strokeWidth={2.6} />
          </View>
        </Animated.View>
      </View>
    </PressableScale>
  );
}
