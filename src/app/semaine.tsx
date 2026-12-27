import { useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeftRight, ChevronLeft, Plus, Share2, Sparkles } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Appear, AppText, Button, Headline, IconButton, PressableScale, Sheet } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { PhotoShade } from '@/components/PhotoShade';
import { CountUp } from '@/components/recettes/CountUp';
import { MenuPoster } from '@/components/recettes/Posters';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { ShareSheet } from '@/components/ShareSheet';
import { useAuth } from '@/lib/auth';
import { haptics } from '@/lib/haptics';
import { usePremium } from '@/lib/premium';
import { duration, euros, menuPrice, useCarnet, usePantry, type Recipe } from '@/lib/recipes';
import { completeWeek, planDay, planRecipes, shopFor, suggestions, useSemaine, weekAhead, type Day } from '@/lib/semaine';
import { colors, lift, radius } from '@/theme/theme';

const close = () => (router.canGoBack() ? router.back() : router.replace('/carnet'));
const open = (r: Recipe) => router.push({ pathname: '/recette/[id]', params: { id: r.id } });
const factsOf = (r: Recipe) => [r.minutes ? duration(r.minutes) : null, r.price !== null ? `${euros(r.price)}/pers.` : null].filter(Boolean).join('  ·  ');

/** Le menu des sept prochains soirs : on remplit, on change un plat, puis tout part dans les courses. */
export default function Semaine() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { profile } = useAuth();
  const carnet = useCarnet();
  const pantry = usePantry();
  const menu = useSemaine();
  const [now] = useState(() => new Date());
  const [picking, setPicking] = useState<Day | null>(null);
  const [sharing, setSharing] = useState(false);

  const { premium } = usePremium();
  const mine = weekAhead(menu, carnet, now);
  // Sans Premium, on montre la semaine que Brocco préparerait, avec les goûts de la personne.
  const [example] = useState(() => (premium || mine.some((d) => d.recipe) ? null : suggestions(menu, carnet, now).slice(0, 7)));
  const days = premium || !example ? mine : mine.map((d, i) => ({ ...d, recipe: example[i] }));
  useEffect(() => {
    // Premium vient d'être pris depuis cet écran : la semaine montrée devient la sienne.
    if (premium && example) planRecipes(example, carnet, now);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [premium]);
  const change = (d: Day) => (premium ? setPicking(d) : router.push('/premium'));
  const planned = days.flatMap((d) => (d.recipe ? [d.recipe] : []));
  const people = profile?.household_size ?? 1;
  // Seul à table, on cuisine la recette entière : le prix compte toutes ses parts, on le dit.
  const portions = planned.reduce((n, r) => n + r.servings, 0);
  const choices = suggestions(menu, carnet, now).slice(0, 24);

  function pick(id: string | null) {
    if (picking) planDay(picking.key, id);
    (id ? haptics.success : haptics.select)();
    setPicking(null);
  }
  function shop() {
    shopFor(planned, profile?.household_size, pantry);
    haptics.success();
    router.dismissTo('/courses');
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 10, paddingHorizontal: 20, paddingBottom: insets.bottom + 116, gap: 22 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <IconButton icon={ChevronLeft} label="Retour" onPress={close} />
          {premium && planned.length ? <IconButton icon={Share2} label="Partager ma semaine" onPress={() => setSharing(true)} /> : null}
        </View>

        <Appear style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Headline lead="Cette" strong="semaine" />
            {planned.length ? (
              <View accessible style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 8 }}>
                <CountUp value={menuPrice(planned, people)} format={euros} variant="h2" style={{ color: colors.green, fontVariant: ['tabular-nums'] }} />
                <AppText variant="caption">{people > 1 ? `pour ${people}, estimé` : `${portions}\u00A0parts, estimé`}</AppText>
              </View>
            ) : <AppText style={{ color: colors.muted, marginTop: 8 }}>Brocco s’occupe des idées.</AppText>}
            {!premium && example ? <AppText variant="caption" style={{ marginTop: 2 }}>Un exemple, d’après tes goûts</AppText> : null}
          </View>
          <View style={{ marginBottom: -6 }}><Brocco mood="chef" size={width < 360 ? 82 : 108} label="" playful /></View>
        </Appear>

        {days.map((d, i) => (
          <Appear key={d.key} index={i + 1}>
            {d.today && d.recipe ? <Tonight recipe={d.recipe} onSwap={() => change(d)} /> : <Row day={d} onSwap={() => change(d)} />}
          </Appear>
        ))}
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12) + 4, backgroundColor: colors.bg, borderTopWidth: 1, borderColor: colors.hairline }}>
        {premium ? null : <Button label="Débloquer ma semaine" onPress={() => router.push('/premium')} style={{ flex: 1 }} />}
        {premium && planned.length < 7 ? <Button icon={Sparkles} label={planned.length ? 'Compléter' : 'Composer ma semaine'} haptic={false} onPress={() => { completeWeek(carnet, now); haptics.success(); }} variant={planned.length ? 'secondary' : 'primary'} style={{ flex: 1, paddingHorizontal: 8 }} /> : null}
        {premium && planned.length ? <Button label={planned.length < 7 ? 'Aux courses' : 'Tout ajouter aux courses'} haptic={false} onPress={shop} style={{ flex: 1, paddingHorizontal: 8 }} /> : null}
      </View>

      <Sheet visible={!!picking} onClose={() => setPicking(null)} label={picking ? `Dîner de ${picking.name.toLowerCase()}` : 'Dîner'}>
        <Headline lead={picking?.today ? 'Ce soir,' : `${picking?.name ?? ''},`} strong={'on mange\u00A0?'} />
        <ScrollView showsVerticalScrollIndicator={false} style={{ height: height * 0.46, marginTop: 14, marginHorizontal: -24 }} contentContainerStyle={{ paddingHorizontal: 24 }}>
          {choices.map((r, i) => (
            <PressableScale key={r.id} accessibilityLabel={`Choisir ${r.title}, ${factsOf(r)}`} haptic={false} onPress={() => pick(r.id)} scaleTo={0.98}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: colors.hairline }}>
              <RecipePhoto recipe={r} iconSize={48} style={{ width: 62, height: 62, borderRadius: 20 }} />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="h2" numberOfLines={2} style={{ fontSize: 16.5, lineHeight: 21 }}>{r.title}</AppText>
                <AppText variant="caption">{factsOf(r)}</AppText>
              </View>
              <Plus size={20} color={colors.green} strokeWidth={2.8} />
            </PressableScale>
          ))}
        </ScrollView>
        {picking?.recipe ? <Button variant="secondary" label="Laisser ce soir libre" haptic={false} onPress={() => pick(null)} style={{ marginTop: 14 }} /> : null}
      </Sheet>

      <ShareSheet visible={sharing} onClose={() => setSharing(false)} title="Ta semaine en affiche" poster={<MenuPoster recipes={planned} price={menuPrice(planned, people)} people={people} />} />
    </View>
  );
}

function SwapButton({ day, light, onPress }: { day: string; light?: boolean; onPress: () => void }) {
  return (
    <PressableScale accessibilityLabel={`Changer le dîner de ${day}`} onPress={onPress} hitSlop={6} scaleTo={0.88}
      style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: light ? colors.bar : colors.line, alignItems: 'center', justifyContent: 'center' }}>
      <ArrowLeftRight size={18} color={colors.ink} strokeWidth={2.5} />
    </PressableScale>
  );
}

/** Ce soir, en grand. */
function Tonight({ recipe, onSwap }: { recipe: Recipe; onSwap: () => void }) {
  return (
    <Animated.View key={recipe.id} entering={FadeIn.duration(320)}>
      <PressableScale accessibilityLabel={`Ce soir : ${recipe.title}, ${factsOf(recipe)}`} onPress={() => open(recipe)} scaleTo={0.98} style={[{ height: 250, borderRadius: radius.xl, backgroundColor: colors.photoShade }, lift]}>
        <View style={{ flex: 1, borderRadius: radius.xl, overflow: 'hidden' }}>
          <RecipePhoto recipe={recipe} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
          <PhotoShade from={0.1} />
          <View style={{ position: 'absolute', left: 22, right: 22, bottom: 20, gap: 4 }}>
            <AppText variant="label" style={{ color: colors.white }}>Ce soir</AppText>
            <AppText variant="title" numberOfLines={2} style={{ fontSize: 27, color: colors.white }}>{recipe.title}</AppText>
            <AppText variant="label" style={{ color: colors.white, opacity: 0.86 }}>{factsOf(recipe)}</AppText>
          </View>
        </View>
      </PressableScale>
      <View style={{ position: 'absolute', right: 14, top: 14 }}><SwapButton light day="ce soir" onPress={onSwap} /></View>
    </Animated.View>
  );
}

function Row({ day, onSwap }: { day: Day; onSwap: () => void }) {
  const { recipe } = day;
  // Sur un petit écran, le nom du plat passe avant le prix.
  const small = useWindowDimensions().width < 360;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ width: 40, alignItems: 'center' }}>
        <AppText variant="caption" maxFontSizeMultiplier={1}>{day.today ? 'Soir' : day.short}</AppText>
        <AppText variant="title" maxFontSizeMultiplier={1} style={{ fontSize: 26, lineHeight: 32, fontVariant: ['tabular-nums'] }}>{day.date}</AppText>
      </View>
      {recipe ? (
        <Animated.View key={recipe.id} entering={FadeInDown.duration(300)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <PressableScale accessibilityLabel={`${day.name} : ${recipe.title}, ${factsOf(recipe)}`} onPress={() => open(recipe)} scaleTo={0.98} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: small ? 10 : 14 }}>
            <RecipePhoto recipe={recipe} iconSize={62} style={{ width: small ? 62 : 78, height: 78, borderRadius: small ? 20 : 24 }} />
            <View style={{ flex: 1, gap: 3 }}>
              <AppText variant="h2" numberOfLines={3} style={{ fontSize: small ? 15 : 16.5, lineHeight: small ? 19 : 21 }}>{recipe.title}</AppText>
              <AppText variant="caption" numberOfLines={1}>{small && recipe.minutes ? duration(recipe.minutes) : factsOf(recipe)}</AppText>
            </View>
          </PressableScale>
          <SwapButton day={day.name.toLowerCase()} onPress={onSwap} />
        </Animated.View>
      ) : (
        <PressableScale accessibilityLabel={`Choisir le dîner de ${day.today ? 'ce soir' : day.name.toLowerCase()}`} onPress={onSwap} scaleTo={0.98}
          style={{ flex: 1, height: 78, borderRadius: 24, backgroundColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20 }}>
          <Plus size={18} color={colors.muted} strokeWidth={2.8} />
          <AppText variant="label" style={{ color: colors.muted }}>Choisir un plat</AppText>
        </PressableScale>
      )}
    </View>
  );
}
