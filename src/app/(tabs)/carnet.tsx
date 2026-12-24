import { useDeferredValue, useRef, useState, type ComponentRef } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Play, Plus, Search, X } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Appear, AppText, Button, Card, IconButton, PressableScale, Screen, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { FilterBar } from '@/components/recettes/FilterBar';
import { RecipeCard } from '@/components/recettes/RecipeCard';
import { RecipePhoto } from '@/components/recettes/RecipePhoto';
import { isFresh, stopCooking, useCooking } from '@/lib/cooking';
import { findRecipe, ideasOfTheDay, searchRecipes, timesCooked, useCarnet, type Filter, type Recipe } from '@/lib/recipes';
import { colors, radius, shadow } from '@/theme/theme';

const layout = LinearTransition.springify().damping(22).stiffness(220);

const EMPTY: Partial<Record<Filter, { title: string; text: string }>> = {
  gardees: { title: 'Rien de gardé pour l’instant', text: 'Touche le cœur d’une recette pour la retrouver ici.' },
  miennes: { title: 'Ta première recette t’attend', text: 'Celle de ta grand-mère, celle du mardi soir… Brocco repère les ingrédients à remplacer.' },
};

function Resume({ recipe, step }: { recipe: Recipe; step: number }) {
  return (
    <Animated.View entering={FadeInDown.springify().damping(17)} exiting={FadeOut.duration(150)} layout={layout}>
      <View style={[{ flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, backgroundColor: colors.ink }, shadow]}>
        <PressableScale accessibilityLabel={`Reprendre ${recipe.title}`} onPress={() => router.push({ pathname: '/cuisine/[id]', params: { id: recipe.id } })}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
          <RecipePhoto recipe={recipe} iconSize={24} style={{ width: 52, height: 52, borderRadius: 17 }} />
          <View style={{ flex: 1 }}>
            <AppText variant="caption" style={{ color: colors.laser }}>En cours, étape {Math.min(step + 1, recipe.steps.length)} sur {recipe.steps.length}</AppText>
            <AppText variant="label" numberOfLines={1} style={{ color: colors.white, fontSize: 15.5 }}>{recipe.title}</AppText>
          </View>
          <Play size={20} color={colors.white} fill={colors.white} />
        </PressableScale>
        <PressableScale accessibilityLabel="Arrêter cette recette" onPress={stopCooking} style={{ width: 46, height: 60, alignItems: 'center', justifyContent: 'center' }}>
          <X size={18} color={colors.faint} strokeWidth={2.6} />
        </PressableScale>
      </View>
    </Animated.View>
  );
}

/** Pile de photos du jour : elle ouvre les idées à balayer. */
function Ideas({ ideas }: { ideas: Recipe[] }) {
  return (
    <PressableScale accessibilityLabel="Voir les idées du jour" onPress={() => router.push('/idees')} scaleTo={0.98}
      style={{ backgroundColor: colors.lav, borderRadius: radius.xl, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ flex: 1, gap: 4 }}>
        <AppText variant="h2" style={{ fontSize: 20, lineHeight: 26 }}>{'On mange quoi\u00A0?'}</AppText>
        <AppText variant="caption" style={{ color: colors.lavInk }}>{ideas.length} idées du jour à garder ou à passer.</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 }}>
          <AppText variant="label" style={{ color: colors.lavInk }}>Choisir</AppText>
          <ChevronRight size={16} color={colors.lavInk} strokeWidth={2.8} />
        </View>
      </View>
      <View style={{ width: 142, height: 122 }}>
        {ideas.slice(0, 3).reverse().map((r, i, all) => {
          const k = all.length - 1 - i;
          return (
            <Animated.View key={r.id} entering={FadeInUp.delay(260 + i * 110).springify().damping(14)} style={{ position: 'absolute', top: 6 + k * 4, right: 6 + k * 24 }}>
              <View style={[{ borderRadius: 24, borderWidth: 4, borderColor: colors.white, transform: [{ rotate: `${6 - k * 9}deg` }, { scale: 1 - k * 0.07 }] }, shadow]}>
                <RecipePhoto recipe={r} style={{ width: 84, height: 98, borderRadius: 20 }} />
              </View>
            </Animated.View>
          );
        })}
      </View>
    </PressableScale>
  );
}

export default function Carnet() {
  const carnet = useCarnet();
  const cooking = useCooking();
  const [filter, setFilter] = useState<Filter>('tout');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [today] = useState(() => new Date());

  const deferred = useDeferredValue(query);
  const list = searchRecipes(carnet, filter, deferred);
  const ideas = ideasOfTheDay(carnet, today);
  const current = cooking && isFresh(cooking, today.getTime()) ? findRecipe(carnet, cooking.recipeId) : undefined;
  const empty = !deferred ? EMPTY[filter] : undefined;
  const columns = [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2 === 1)];
  const add = () => router.push('/recette/nouvelle');

  return (
    <Screen>
      <Appear style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <AppText variant="title" accessibilityRole="header" style={{ flex: 1, fontSize: 30, lineHeight: 38 }}>Mon carnet</AppText>
        <IconButton icon={searching ? X : Search} label={searching ? 'Fermer la recherche' : 'Chercher une recette'}
          onPress={() => {
            setQuery('');
            setSearching(!searching);
          }} />
        <IconButton icon={Plus} label="Ajouter une recette" bg={colors.ink} color={colors.white} onPress={add} />
      </Appear>

      {searching ? (
        <Animated.View entering={FadeInDown.duration(220)} exiting={FadeOut.duration(120)}>
          <TextField ref={input} autoFocus value={query} onChangeText={setQuery} placeholder="Un plat, ou ce qu’il te reste au frigo" accessibilityLabel="Chercher une recette" returnKeyType="search" autoCorrect={false} />
        </Animated.View>
      ) : null}

      {current && cooking ? <Resume recipe={current} step={cooking.step} /> : null}

      {!searching && ideas.length > 2 ? (
        <Animated.View layout={layout} exiting={FadeOut.duration(120)}><Appear index={1}><Ideas ideas={ideas} /></Appear></Animated.View>
      ) : null}

      <Animated.View layout={layout}><Appear index={2}><FilterBar value={filter} onChange={setFilter} /></Appear></Animated.View>

      {list.length ? (
        <Animated.View layout={layout} style={{ flexDirection: 'row', gap: 14 }}>
          {columns.map((column, c) => (
            <View key={c} style={{ flex: 1, gap: 20 }}>
              {column.map((r, i) => (
                <Animated.View key={r.id} layout={layout} entering={FadeInDown.delay(Math.min(i * 2 + c, 7) * 45).duration(320)} exiting={FadeOut.duration(110)}>
                  <RecipeCard recipe={r} saved={carnet.saved.includes(r.id)} cooked={timesCooked(carnet, r.id)} />
                </Animated.View>
              ))}
            </View>
          ))}
        </Animated.View>
      ) : (
        <Animated.View key={filter} entering={FadeIn.duration(240)}>
          <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
            <Brocco mood={empty ? 'wave' : 'wow'} size={92} label="" playful />
            <AppText variant="h2" style={{ fontSize: 19, textAlign: 'center' }}>{empty?.title ?? 'Aucune recette trouvée'}</AppText>
            <AppText variant="caption" style={{ textAlign: 'center' }}>{empty?.text ?? 'Essaie avec un seul ingrédient, ou enlève le filtre.'}</AppText>
            {filter === 'miennes' ? <Button label="Ajouter une recette" icon={Plus} onPress={add} style={{ marginTop: 8 }} /> : null}
          </Card>
        </Animated.View>
      )}
    </Screen>
  );
}
