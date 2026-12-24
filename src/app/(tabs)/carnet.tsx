import { useDeferredValue, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ArrowRight, Play, Plus, Search, X } from 'lucide-react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Appear, AppText, Button, PressableScale, Screen, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Object3D } from '@/components/Object3D';
import { FilterBar } from '@/components/recettes/FilterBar';
import { RecipeCard } from '@/components/recettes/RecipeCard';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { WeekStrip } from '@/components/recettes/WeekStrip';
import { SCENES } from '@/components/Scene';
import { useSemaine, weekAhead } from '@/lib/semaine';
import { isFresh, stopCooking, useCooking } from '@/lib/cooking';
import { photoSource } from '@/lib/photos';
import { findRecipe, ideasOfTheDay, searchRecipes, timesCooked, useCarnet, type Cooked, type Filter, type Recipe } from '@/lib/recipes';
import { colors, fonts, lift, radius } from '@/theme/theme';

const layout = LinearTransition.duration(300).easing(Easing.out(Easing.cubic));
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const day = (at: number) => `${new Date(at).getDate()} ${MONTHS[new Date(at).getMonth()]}`;
/** Hauteurs des photos, colonne par colonne : la grille respire au lieu de former un damier. */
const RATIOS = [[0.8, 1, 0.9], [1, 0.82, 0.94]];
/** Le catalogue est long : les cartes arrivent par paquets, au fil du défilement. */
const PAGE = 16;

const EMPTY: Partial<Record<Filter, { title: string; text: string }>> = {
  gardees: { title: 'Rien de gardé pour l’instant', text: 'Touche le cœur d’une recette pour la retrouver ici.' },
  miennes: { title: 'Ta première recette t’attend', text: 'Celle de ta grand-mère, celle du mardi soir… Brocco repère les ingrédients à remplacer.' },
};

function Resume({ recipe, step }: { recipe: Recipe; step: number }) {
  return (
    <Animated.View entering={FadeInDown.duration(380)} exiting={FadeOut.duration(150)} layout={layout} style={[{ flexDirection: 'row', alignItems: 'center', height: 84, borderRadius: 30, backgroundColor: colors.ink }, lift]}>
      <PressableScale accessibilityLabel={`Reprendre ${recipe.title}`} onPress={() => router.push({ pathname: '/cuisine/[id]', params: { id: recipe.id } })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 10 }}>
        <RecipePhoto recipe={recipe} iconSize={56} style={{ width: 64, height: 64, borderRadius: 22 }} />
        <View style={{ flex: 1 }}>
          <AppText variant="h2" numberOfLines={1} style={{ fontSize: 17, lineHeight: 23, color: colors.white }}>{recipe.title}</AppText>
          <AppText variant="caption" style={{ color: colors.white, opacity: 0.66 }}>Étape {Math.min(step + 1, recipe.steps.length)} sur {recipe.steps.length}</AppText>
        </View>
        <Play size={20} color={colors.white} fill={colors.white} />
      </PressableScale>
      <PressableScale accessibilityLabel="Arrêter cette recette" onPress={stopCooking} style={{ width: 52, height: 64, alignItems: 'center', justifyContent: 'center' }}>
        <X size={18} color={colors.white} opacity={0.5} strokeWidth={2.6} />
      </PressableScale>
    </Animated.View>
  );
}

/** Les assiettes autour de Brocco, sur la couverture du carnet, placées depuis la droite. La dernière n'a sa place que sur un écran assez large. */
const PLATES = [{ right: 12, top: 14, size: 86 }, { right: 146, top: 112, size: 74 }, { right: 96, top: 58, size: 56 }];

/** Le moment fort de l'écran : la couverture du menu du jour, posée sur la pile de recettes. Touchée, elle s'ouvre. */
function Ideas({ ideas }: { ideas: Recipe[] }) {
  const { width } = useWindowDimensions();
  return (
    <PressableScale accessibilityLabel={`On mange quoi\u00A0? Ouvrir les ${ideas.length} idées du jour`} onPress={() => router.push('/idees')} scaleTo={0.98} style={{ height: 306 }}>
      {ideas.slice(1, 3).reverse().map((r, i) => (
        <RecipePhoto key={r.id} recipe={r} style={{ position: 'absolute', left: i ? 13 : 28, right: i ? 13 : 28, bottom: i ? 11 : 0, height: 120, borderRadius: radius.xl, opacity: i ? 0.8 : 0.5 }} />
      ))}
      <View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 22, borderRadius: radius.xl, backgroundColor: colors.honey }, lift]}>
        <View style={{ flex: 1, borderRadius: radius.xl, overflow: 'hidden' }}>
          <Image source={SCENES.melange} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="bottom" accessible={false} />
          {ideas.slice(0, width < 370 ? 2 : 3).map((r, i) => (
            <View key={r.id} style={[{ position: 'absolute', right: PLATES[i].right, top: PLATES[i].top, width: PLATES[i].size, height: PLATES[i].size, borderRadius: PLATES[i].size / 2, padding: 4, backgroundColor: colors.white }, lift]}>
              <RecipePhoto recipe={r} iconSize={PLATES[i].size * 0.6} style={{ flex: 1, borderRadius: PLATES[i].size / 2 }} />
            </View>
          ))}
          <View style={{ position: 'absolute', right: 4, bottom: 4 }}><Brocco mood="chef" size={158} label="" /></View>
          <View style={{ position: 'absolute', left: 22, top: 20 }}>
            <AppText variant="h2" maxFontSizeMultiplier={1} style={{ fontFamily: fonts.regular, fontSize: 24, lineHeight: 28, letterSpacing: -0.5 }}>On mange</AppText>
            <AppText variant="display" maxFontSizeMultiplier={1} style={{ fontSize: width < 370 ? 50 : 56, marginTop: -6 }}>{'quoi\u00A0?'}</AppText>
          </View>
          <View style={{ position: 'absolute', left: 18, bottom: 18, height: 54, borderRadius: 27, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 20, paddingRight: 7 }}>
            <AppText variant="h2" maxFontSizeMultiplier={1} style={{ fontSize: 16, color: colors.white }}>{ideas.length} idées</AppText>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}><ArrowRight size={19} color={colors.ink} strokeWidth={2.6} /></View>
          </View>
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
              style={[{ width: 148, padding: 8, paddingBottom: 12, borderRadius: 24, backgroundColor: colors.white, gap: 8, transform: [{ rotate: TURNS[i % TURNS.length] }] }, lift]}>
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
  const { width } = useWindowDimensions();
  const carnet = useCarnet();
  const shots = carnet.cooked.filter((k): k is Cooked & { photo: string } => !!k.photo).slice(0, 12);
  const cooking = useCooking();
  const menu = useSemaine();
  const [filter, setFilter] = useState<Filter>('tout');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [today] = useState(() => new Date());

  const deferred = useDeferredValue(query);
  const list = searchRecipes(carnet, filter, deferred);
  const ideas = ideasOfTheDay(carnet, today);
  const current = cooking && isFresh(cooking, today.getTime()) ? findRecipe(carnet, cooking.recipeId) : undefined;
  const empty = !deferred ? EMPTY[filter] : undefined;
  const visible = list.slice(0, shown);
  const columns = [visible.filter((_, i) => i % 2 === 0), visible.filter((_, i) => i % 2 === 1)];
  const add = () => router.push('/recette/nouvelle');
  const saved = carnet.saved.length + carnet.mine.length;

  return (
    <Screen style={{ gap: 26 }} onNearEnd={shown < list.length ? () => setShown(shown + PAGE) : undefined}>
      <Appear style={{ flexDirection: 'row', alignItems: 'flex-end', minHeight: 150 }}>
        <View style={{ flex: 1, paddingBottom: 14, zIndex: 1 }}>
          <AppText variant="display" accessibilityRole="header">{'Mon\ncarnet'}</AppText>
          <AppText style={{ color: colors.muted, marginTop: 4 }}>{saved ? `${saved} recette${saved > 1 ? 's' : ''} à toi` : 'Garde ce que tu aimes'}</AppText>
        </View>
        <View style={{ marginRight: -22, marginTop: -14, marginLeft: -40 }}><Object3D name="cuisine" size={width < 360 ? 150 : 188} /></View>
      </Appear>

      <Appear index={1} style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <TextField value={query} onChangeText={(t) => { setQuery(t); setShown(PAGE); }} placeholder="Plat, ingrédient" accessibilityLabel="Chercher une recette" returnKeyType="search" autoCorrect={false}
            style={{ height: 62, borderRadius: 24, paddingLeft: 50, paddingRight: query ? 50 : 18 }} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 19, top: 21 }}><Search size={20} color={colors.muted} strokeWidth={2.5} /></View>
          {query ? (
            <PressableScale accessibilityLabel="Effacer la recherche" onPress={() => { setQuery(''); setShown(PAGE); }} style={{ position: 'absolute', right: 4, top: 8, width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
              <X size={18} color={colors.muted} strokeWidth={2.6} />
            </PressableScale>
          ) : null}
        </View>
        <PressableScale accessibilityLabel="Ajouter une recette" onPress={add} scaleTo={0.92} style={{ width: 62, height: 62, borderRadius: 24, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Plus size={25} color={colors.white} strokeWidth={2.6} />
        </PressableScale>
      </Appear>

      {current && cooking ? <Resume recipe={current} step={cooking.step} /> : null}

      {!query && ideas.length > 2 ? (
        <Animated.View layout={layout} exiting={FadeOut.duration(120)}><Appear index={2}><Ideas ideas={ideas} /></Appear></Animated.View>
      ) : null}

      {!query ? <Animated.View layout={layout} exiting={FadeOut.duration(120)}><Appear index={3}><WeekStrip days={weekAhead(menu, carnet, today)} /></Appear></Animated.View> : null}

      {!query && shots.length ? <Animated.View layout={layout} entering={FadeIn.duration(300)} exiting={FadeOut.duration(120)}><Dishes shots={shots} carnet={carnet} /></Animated.View> : null}

      <Animated.View layout={layout}><Appear index={3}><FilterBar value={filter} onChange={(f) => { setFilter(f); setShown(PAGE); }} /></Appear></Animated.View>

      {list.length ? (
        <Animated.View layout={layout} style={{ flexDirection: 'row', gap: 16 }}>
          {columns.map((column, c) => (
            <View key={c} style={{ flex: 1, gap: 28 }}>
              {column.map((r, i) => (
                <Animated.View key={r.id} layout={layout} entering={FadeInDown.delay(Math.min((i % (PAGE / 2)) * 2 + c, 7) * 45).duration(380)} exiting={FadeOut.duration(110)}>
                  <RecipeCard recipe={r} saved={carnet.saved.includes(r.id)} cooked={timesCooked(carnet, r.id)} ratio={RATIOS[c][i % 3]} />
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
