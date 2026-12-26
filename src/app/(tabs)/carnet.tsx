import { useDeferredValue, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { ArrowRight, Play, Plus, Search, X } from 'lucide-react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Appear, AppText, Button, PressableScale, Screen, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { MotionContext } from '@/components/motion';
import { Object3D } from '@/components/Object3D';
import { FilterBar } from '@/components/recettes/FilterBar';
import { RecipeCard } from '@/components/recettes/RecipeCard';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { MenuStage } from '@/components/recettes/MenuStage';
import { WeekStrip } from '@/components/recettes/WeekStrip';
import { useSemaine, weekAhead } from '@/lib/semaine';
import { isFresh, stopCooking, useCooking } from '@/lib/cooking';
import { photoSource } from '@/lib/photos';
import { usePremium } from '@/lib/premium';
import { findRecipe, ideasOfTheDay, searchRecipes, timesCooked, useCarnet, type Cooked, type Filter, type Recipe } from '@/lib/recipes';
import { colors, lift } from '@/theme/theme';

const layout = LinearTransition.duration(300).easing(Easing.out(Easing.cubic));
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const day = (at: number) => `${new Date(at).getDate()} ${MONTHS[new Date(at).getMonth()]}`;
/** Le catalogue est long : les cartes arrivent par paquets, au fil du défilement. */
const PAGE = 16;

const EMPTY: Partial<Record<Filter, { title: string; text: string }>> = {
  gardees: { title: 'Rien de gardé pour l’instant', text: 'Touche le cœur d’une recette pour la retrouver ici.' },
  miennes: { title: 'Ta première recette t’attend', text: 'Celle de ta grand-mère, celle du mardi soir… Brocco repère les ingrédients à remplacer.' },
};

function Resume({ recipe, step }: { recipe: Recipe; step: number }) {
  return (
    <Animated.View entering={FadeInDown.duration(380)} exiting={FadeOut.duration(150)} layout={layout} style={[{ flexDirection: 'row', alignItems: 'center', height: 84, borderRadius: 30, backgroundColor: colors.strong }, lift]}>
      <PressableScale accessibilityLabel={`Reprendre ${recipe.title}`} onPress={() => router.push({ pathname: '/cuisine/[id]', params: { id: recipe.id } })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 10 }}>
        <RecipePhoto recipe={recipe} iconSize={56} style={{ width: 64, height: 64, borderRadius: 22 }} />
        <View style={{ flex: 1 }}>
          <AppText variant="h2" numberOfLines={1} style={{ fontSize: 17, lineHeight: 23, color: colors.onStrong }}>{recipe.title}</AppText>
          <AppText variant="caption" style={{ color: colors.onStrong, opacity: 0.66 }}>Étape {Math.min(step + 1, recipe.steps.length)} sur {recipe.steps.length}</AppText>
        </View>
        <Play size={20} color={colors.onStrong} fill={colors.onStrong} />
      </PressableScale>
      <PressableScale accessibilityLabel="Arrêter cette recette" onPress={stopCooking} style={{ width: 52, height: 64, alignItems: 'center', justifyContent: 'center' }}>
        <X size={18} color={colors.onStrong} opacity={0.5} strokeWidth={2.6} />
      </PressableScale>
    </Animated.View>
  );
}

/** Le moment fort de l'écran : les plats du jour tournent autour de Brocco. Touchée, la carte s'ouvre sur les recettes à balayer. */
function Ideas({ ideas, moving }: { ideas: Recipe[]; moving: boolean }) {
  const { width } = useWindowDimensions();
  const wide = width - 40;
  const tall = Math.min(360, wide * 0.98);
  return (
    <PressableScale accessibilityLabel={`On mange quoi\u00A0? Ouvrir les ${ideas.length} idées du jour`} onPress={() => router.push('/idees')} scaleTo={0.97} style={[{ height: tall, borderRadius: 32, backgroundColor: colors.honey }]}>
      <View style={{ flex: 1, borderRadius: 32, overflow: 'hidden' }}>
        <MenuStage recipes={ideas} width={wide} height={tall} foot={74} moving={moving} />
        <View style={{ position: 'absolute', left: 12, right: 12, bottom: 12, height: 54, borderRadius: 22, backgroundColor: colors.strong, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 }}>
          <AppText variant="h2" numberOfLines={1} style={{ flex: 1, fontSize: 17, color: colors.onStrong }}>{ideas.length} idées pour ce soir</AppText>
          <ArrowRight size={21} color={colors.onStrong} strokeWidth={2.5} />
        </View>
      </View>
    </PressableScale>
  );
}

const TURNS = ['-4deg', '3deg', '-2deg', '5deg'];

/** Les vraies photos des plats cuisinés, comme des tirages collés dans un carnet. */
function Dishes({ shots, carnet }: { shots: (Cooked & { photo: string })[]; carnet: Parameters<typeof findRecipe>[0] }) {
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 25, lineHeight: 31, letterSpacing: -0.8 }}>Cuisinés par toi</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 14, paddingHorizontal: 24, paddingTop: 14, paddingBottom: 30 }}>
        {shots.map((s, i) => {
          const title = findRecipe(carnet, s.id)?.title ?? '';
          return (
            <PressableScale key={s.at} accessibilityLabel={`${title}, cuisiné le ${day(s.at)}`} onPress={() => router.push({ pathname: '/recette/[id]', params: { id: s.id } })}
              style={[{ width: 148, padding: 8, paddingBottom: 12, borderRadius: 24, backgroundColor: colors.surface, gap: 8, transform: [{ rotate: TURNS[i % TURNS.length] }] }, lift]}>
              <Image source={photoSource(s.photo)} style={{ width: 132, height: 132, borderRadius: 17, backgroundColor: colors.line }} contentFit="cover" transition={200} />
              <View style={{ paddingHorizontal: 5 }}>
                <AppText variant="label" numberOfLines={1}>{title}</AppText>
                <AppText variant="caption">{day(s.at)}</AppText>
              </View>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function Carnet() {
  const carnet = useCarnet();
  const shots = carnet.cooked.filter((k): k is Cooked & { photo: string } => !!k.photo).slice(0, 12);
  const cooking = useCooking();
  const { premium, opens } = usePremium();
  const menu = useSemaine();
  const focused = useIsFocused();
  const [filter, setFilter] = useState<Filter>('tout');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [away, setAway] = useState(false);
  const [today] = useState(() => new Date());

  const deferred = useDeferredValue(query);
  // Ce qu'on peut cuisiner tout de suite passe devant.
  const list = searchRecipes(carnet, filter, deferred).sort((a, b) => Number(!opens(a)) - Number(!opens(b)));
  const ideas = ideasOfTheDay(carnet, today, 7, premium ? undefined : opens);
  const current = cooking && isFresh(cooking, today.getTime()) ? findRecipe(carnet, cooking.recipeId) : undefined;
  const empty = !deferred ? EMPTY[filter] : undefined;
  const visible = list.slice(0, shown);
  const columns = [visible.filter((_, i) => i % 2 === 0), visible.filter((_, i) => i % 2 === 1)];
  const add = () => router.push('/recette/nouvelle');

  return (
    <Screen style={{ gap: 20 }} onAway={setAway} onNearEnd={shown < list.length ? () => setShown(shown + PAGE) : undefined}>
      <Appear style={{ alignItems: 'center', marginTop: -4, marginBottom: 2 }}>
        <Object3D name="cuisine" size={150} />
        <AppText variant="display" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={{ textAlign: 'center', marginTop: -6 }}>Mon carnet</AppText>
      </Appear>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <TextField value={query} onChangeText={(t) => { setQuery(t); setShown(PAGE); }} placeholder="Plat, ingrédient" accessibilityLabel="Chercher une recette" returnKeyType="search" autoCorrect={false}
            style={{ height: 54, paddingLeft: 48, paddingRight: query ? 50 : 18 }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 18, top: 17 }}><Search size={20} color={colors.muted} strokeWidth={2.5} /></View>
          {query ? (
            <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} style={{ position: 'absolute', right: 4, top: 4 }}>
              <PressableScale accessibilityLabel="Effacer la recherche" onPress={() => { setQuery(''); setShown(PAGE); }} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
                <X size={18} color={colors.muted} strokeWidth={2.6} />
              </PressableScale>
            </Animated.View>
          ) : null}
        </View>
        <PressableScale accessibilityLabel="Ajouter une recette" onPress={add} scaleTo={0.92} style={{ width: 54, height: 54, borderRadius: 20, backgroundColor: colors.strong, alignItems: 'center', justifyContent: 'center' }}>
          <Plus size={23} color={colors.onStrong} strokeWidth={2.6} />
        </PressableScale>
      </View>

      {current && cooking ? <Resume recipe={current} step={cooking.step} /> : null}

      {!query && ideas.length > 2 ? (
        <Animated.View layout={layout} exiting={FadeOut.duration(120)}><Appear index={2}><MotionContext.Provider value={focused && !away}><Ideas ideas={ideas} moving={focused && !away} /></MotionContext.Provider></Appear></Animated.View>
      ) : null}

      {!query ? <Animated.View layout={layout} exiting={FadeOut.duration(120)}><Appear index={3}><WeekStrip days={weekAhead(menu, carnet, today)} locked={!premium} /></Appear></Animated.View> : null}

      {!query && shots.length ? <Animated.View layout={layout} entering={FadeIn.duration(300)} exiting={FadeOut.duration(120)}><Dishes shots={shots} carnet={carnet} /></Animated.View> : null}

      <Animated.View layout={layout}><Appear index={3}><FilterBar value={filter} onChange={(f) => { setFilter(f); setShown(PAGE); }} /></Appear></Animated.View>

      {list.length ? (
        <Animated.View layout={layout} style={{ flexDirection: 'row', gap: 16 }}>
          {columns.map((column, c) => (
            <View key={c} style={{ flex: 1, gap: 24 }}>
              {column.map((r, i) => (
                <Animated.View key={r.id} layout={layout} entering={FadeInDown.delay(Math.min((i % (PAGE / 2)) * 2 + c, 7) * 45).duration(380)} exiting={FadeOut.duration(110)}>
                  <RecipeCard recipe={r} locked={!opens(r)} saved={carnet.saved.includes(r.id)} cooked={timesCooked(carnet, r.id)} />
                </Animated.View>
              ))}
            </View>
          ))}
        </Animated.View>
      ) : (
        <Animated.View key={filter} entering={FadeIn.duration(300)} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Brocco mood={empty ? 'wave' : 'wow'} size={104} label="" playful />
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="h2" style={{ fontSize: 23, lineHeight: 28, letterSpacing: -0.7 }}>{empty?.title ?? 'Aucune recette trouvée'}</AppText>
            <AppText style={{ color: colors.muted }}>{empty?.text ?? 'Essaie avec un seul ingrédient, ou reviens sur « Tout ».'}</AppText>
          </View>
        </Animated.View>
      )}
      {!list.length && filter === 'miennes' && !deferred ? <Button label="Ajouter une recette" onPress={add} /> : null}
    </Screen>
  );
}
