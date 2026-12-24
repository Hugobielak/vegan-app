import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, Check, Images, Leaf, Plus, Timer, Trash2, X } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Appear, AppText, Button, Card, IconButton, PressableScale, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Stepper } from '@/components/recettes/Stepper';
import { clock } from '@/lib/cooking';
import { haptics } from '@/lib/haptics';
import { createStore } from '@/lib/store';
import { deletePhoto, keepPhoto, photoSource } from '@/lib/photos';
import { findTimer, formatAmount, parseIngredient, writeIngredient } from '@/lib/quantities';
import { duration, findRecipe, removeMine, saveMine, useCarnet, type Recipe } from '@/lib/recipes';
import { veganSwap } from '@/lib/veganCheck';
import { colors, fonts, radius, shadow } from '@/theme/theme';

/** Ce qu'on tape, gardé tel quel : quantités et minuteurs sont relus à l'affichage. */
type Draft = { title: string; photo: string | null; minutes: number; servings: number; ingredients: string[]; steps: string[] };
const BLANK: Draft = { title: '', photo: null, minutes: 30, servings: 2, ingredients: [], steps: [] };
const draftStore = createStore<Draft>('brouillon.v1', BLANK);
const layout = LinearTransition.springify().damping(22).stiffness(220);

const fromRecipe = (r: Recipe): Draft => ({
  title: r.title, photo: typeof r.photo === 'string' ? r.photo : null, minutes: r.minutes ?? 30, servings: r.servings,
  ingredients: r.ingredients.map(writeIngredient), steps: r.steps.map((s) => s.text),
});
const isBlank = (d: Draft) => !d.title && !d.photo && !d.ingredients.length && !d.steps.length;
const close = () => (router.canGoBack() ? router.back() : router.replace('/carnet'));

/** Découpe un texte collé en lignes, sans les puces ni les numéros. */
const lines = (text: string) => text.split(/\n+/).map((l) => l.replace(/^\s*(?:[-•*·]|(?:étape\s*)?\d+\s*[.):](?!\d))\s*/i, '').trim()).filter(Boolean);

/** Remplace un ingrédient animal en gardant la quantité (un œuf vaut 60 g de tofu soyeux). */
function swapped(line: string, swap: string) {
  const i = parseIngredient(line);
  const egg = swap === 'Tofu soyeux';
  return writeIngredient(egg ? { name: swap, q: (i.q ?? 1) * 60, unit: 'g' } : { ...i, name: swap });
}

export default function NouvelleRecette() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const carnet = useCarnet();
  const edited = id ? findRecipe(carnet, id) : undefined;
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<Draft>(() => (edited ? fromRecipe(edited) : draftStore.get()));
  const [restored, setRestored] = useState(() => !edited && !isBlank(draft));
  const [ingredient, setIngredient] = useState('');
  const [step, setStep] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // Pendant la saisie, la liste grandit au-dessus du champ : on défile d'autant pour qu'il reste au-dessus du clavier.
  const place = useRef({ y: 0, height: 0, typing: false });
  const title = useRef<ComponentRef<typeof TextInput>>(null);
  const shake = useSharedValue(0);
  const shaking = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));

  function change(patch: Partial<Draft>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    setError(null);
    // Une nouvelle recette se retrouve même si on ferme l'app au milieu.
    if (!edited) draftStore.set(next);
  }

  async function applyPhoto(result: ImagePicker.ImagePickerResult) {
    const uri = result.canceled ? null : result.assets?.[0]?.uri;
    if (!uri) return;
    try {
      const photo = await keepPhoto(uri);
      const old = draft.photo;
      change({ photo });
      if (old && old !== edited?.photo) deletePhoto(old);
      haptics.success();
    } catch {
      setError('La photo n’a pas pu être copiée. Réessaie.');
    }
  }

  async function pick(from: 'camera' | 'library') {
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 };
    if (from === 'library') return applyPhoto(await ImagePicker.launchImageLibraryAsync(options));
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) return setError('Autorise l’appareil photo dans les réglages du téléphone, ou choisis une photo existante.');
    return applyPhoto(await ImagePicker.launchCameraAsync(options));
  }

  function save() {
    // Ce qui est encore dans les champs compte aussi : on ne perd pas la dernière ligne.
    const ingredients = [...draft.ingredients, ...lines(ingredient)];
    const steps = [...draft.steps, ...lines(step)];
    const problem = !draft.title.trim() ? 'Donne un nom à ta recette.' : !ingredients.length ? 'Ajoute au moins un ingrédient.' : null;
    if (problem) {
      haptics.warning();
      setError(problem);
      shake.set(withSequence(withTiming(-8, { duration: 50 }), withRepeat(withTiming(8, { duration: 80 }), 3, true), withTiming(0, { duration: 50 })));
      if (!draft.title.trim()) {
        scroll.current?.scrollTo({ y: 0, animated: true });
        title.current?.focus();
      }
      return;
    }
    const saved = saveMine({
      title: draft.title.trim(), pitch: null, photo: draft.photo, minutes: draft.minutes, servings: draft.servings, price: null, protein: null, tags: [],
      ingredients: ingredients.map(parseIngredient), steps: steps.map((text) => ({ text, seconds: findTimer(text) })),
    }, edited?.id);
    haptics.success();
    if (edited) return close();
    draftStore.set(BLANK);
    router.replace({ pathname: '/recette/[id]', params: { id: saved } });
  }

  function remove() {
    if (!edited) return;
    if (!confirming) {
      haptics.warning();
      return setConfirming(true);
    }
    router.dismissTo('/carnet');
    removeMine(edited.id);
  }

  const onTyping = (typing: boolean) => { place.current.typing = typing; };
  const animal = draft.ingredients.filter((l) => veganSwap(parseIngredient(l).name)).length;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'android' ? 'height' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 20, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconButton icon={X} label="Fermer" onPress={close} />
        <AppText variant="h2" accessibilityRole="header" style={{ flex: 1 }}>{edited ? 'Modifier la recette' : 'Nouvelle recette'}</AppText>
      </View>

      <ScrollView ref={scroll} scrollEventThrottle={32} onScroll={(e) => { place.current.y = e.nativeEvent.contentOffset.y; }}
        onContentSizeChange={(_, h) => {
          const grown = h - place.current.height;
          place.current.height = h;
          if (place.current.typing && grown > 0) scroll.current?.scrollTo({ y: place.current.y + grown, animated: true });
        }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 20, paddingBottom: 30 }}>
        {restored ? (
          <Animated.View entering={FadeInDown} exiting={FadeOut.duration(120)}>
            <Card tone="butter" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderRadius: 22 }}>
              <AppText variant="label" style={{ flex: 1, color: colors.butterInk }}>Brouillon retrouvé</AppText>
              <PressableScale onPress={() => { if (draft.photo) deletePhoto(draft.photo); change(BLANK); setRestored(false); }} hitSlop={8} style={{ paddingVertical: 8, paddingHorizontal: 6 }}>
                <AppText variant="label" style={{ color: colors.butterInk, textDecorationLine: 'underline' }}>Repartir de zéro</AppText>
              </PressableScale>
            </Card>
          </Animated.View>
        ) : null}

        <Appear>
          {draft.photo ? (
            <Animated.View entering={FadeIn}>
              <Image source={photoSource(draft.photo)} style={{ height: 230, borderRadius: radius.xl, backgroundColor: colors.line }} contentFit="cover" transition={200} accessibilityLabel="Photo de ta recette" />
              <View style={{ position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', gap: 8 }}>
                <IconButton icon={Images} label="Changer la photo" bg={colors.bar} onPress={() => pick('library')} />
                <IconButton icon={Camera} label="Reprendre une photo" bg={colors.bar} onPress={() => pick('camera')} />
              </View>
            </Animated.View>
          ) : (
            <View style={{ borderRadius: radius.xl, backgroundColor: colors.lav, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Brocco mood="chef" size={86} label="" playful />
              <View style={{ flex: 1, gap: 10 }}>
                <AppText variant="label" style={{ fontSize: 16 }}>Une photo, ça donne faim</AppText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <PhotoButton icon={Images} label="Choisir" onPress={() => pick('library')} />
                  <PhotoButton icon={Camera} label="Prendre" onPress={() => pick('camera')} />
                </View>
              </View>
            </View>
          )}
        </Appear>

        <Appear index={1}><TextField ref={title} label="Nom" value={draft.title} onChangeText={(t) => change({ title: t })} placeholder="Lasagnes du dimanche" maxLength={80} returnKeyType="done" /></Appear>

        <Appear index={2}>
          <Card style={{ paddingVertical: 8 }}>
            <Row label="Temps total"><Stepper value={draft.minutes} onChange={(minutes) => change({ minutes })} min={5} max={300} step={5} label="Temps total" format={duration} valueWidth={76} bg={colors.bg} /></Row>
            <View style={{ height: 1, backgroundColor: colors.line }} />
            <Row label="Portions"><Stepper value={draft.servings} onChange={(servings) => change({ servings })} max={24} label="Portions" valueWidth={76} bg={colors.bg} /></Row>
          </Card>
        </Appear>

        <Appear index={3} style={{ gap: 10 }}>
          <Header title="Ingrédients" hint="Un par ligne, ou colle toute la liste" />
          {animal ? (
            <Animated.View entering={FadeInDown.springify().damping(15)} exiting={FadeOut.duration(120)} layout={layout}>
              <Card tone="rose" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingLeft: 10, borderRadius: 22 }}>
                <Brocco mood="worried" size={44} label="" />
                <AppText variant="label" style={{ flex: 1, color: colors.roseInk }}>{animal > 1 ? `${animal} ingrédients à remplacer` : 'Un ingrédient à remplacer'}</AppText>
                <PressableScale hitSlop={6} onPress={() => {
                  haptics.success();
                  change({ ingredients: draft.ingredients.map((l) => { const s = veganSwap(parseIngredient(l).name); return s ? swapped(l, s) : l; }) });
                }} style={{ backgroundColor: colors.roseInk, borderRadius: 14, paddingHorizontal: 14, height: 40, justifyContent: 'center' }}>
                  <AppText variant="label" style={{ color: colors.white }}>Véganiser</AppText>
                </PressableScale>
              </Card>
            </Animated.View>
          ) : null}
          <Lines onTyping={onTyping} items={draft.ingredients} text={ingredient} setText={setIngredient} onChange={(ingredients) => change({ ingredients })} placeholder="200 g de lentilles" label="Ingrédient"
            render={(line) => {
              const i = parseIngredient(line);
              const swap = veganSwap(i.name);
              return (
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <AppText variant="label" style={{ flex: 1, fontSize: 15.5, lineHeight: 21 }}>{i.name}</AppText>
                    <AppText variant="caption" style={{ fontSize: 14, lineHeight: 21 }}>{formatAmount(i)}</AppText>
                  </View>
                  {swap ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Leaf size={13} color={colors.roseInk} strokeWidth={2.6} />
                      <AppText variant="caption" style={{ color: colors.roseInk }}>Pas vegan. Essaie : {swap.charAt(0).toLowerCase() + swap.slice(1)}</AppText>
                    </View>
                  ) : null}
                </View>
              );
            }} />
        </Appear>

        <Appear index={4} style={{ gap: 10 }}>
          <Header title="Préparation" hint="« 15 min » crée un minuteur" />
          <Lines onTyping={onTyping} numbered multiline items={draft.steps} text={step} setText={setStep} onChange={(steps) => change({ steps })} placeholder="Mijoter 15 min" label="Étape"
            render={(line) => {
              const seconds = findTimer(line);
              return (
                <View style={{ flex: 1, gap: 6 }}>
                  <AppText>{line}</AppText>
                  {seconds ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Timer size={14} color={colors.green} strokeWidth={2.6} />
                      <AppText variant="label" style={{ fontSize: 13, color: colors.green }}>{clock(seconds)}</AppText>
                    </View>
                  ) : null}
                </View>
              );
            }} />
        </Appear>

        {edited ? (
          <Button variant="secondary" icon={Trash2} label={confirming ? 'Toucher encore pour supprimer' : 'Supprimer la recette'} onPress={remove} />
        ) : null}
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12) + 4, gap: 8, backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}>
        {error ? <Animated.View entering={FadeInDown.duration(200)} accessibilityLiveRegion="assertive"><AppText variant="label" style={{ color: colors.roseInk, textAlign: 'center' }}>{error}</AppText></Animated.View> : null}
        <Animated.View style={shaking}><Button label="Enregistrer" icon={Check} haptic={false} onPress={save} /></Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}

function PhotoButton({ icon: Icon, label, onPress }: { icon: typeof Camera; label: string; onPress: () => void }) {
  return (
    <PressableScale accessibilityLabel={`${label} une photo`} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.surface }}>
      <Icon size={17} color={colors.lavInk} strokeWidth={2.5} />
      <AppText variant="label" style={{ color: colors.lavInk }}>{label}</AppText>
    </PressableScale>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60 }}>
      <AppText variant="label" style={{ flex: 1, fontSize: 15.5 }}>{label}</AppText>
      {children}
    </View>
  );
}

function Header({ title, hint }: { title: string; hint: string }) {
  return (
    <View>
      <AppText variant="h2" accessibilityRole="header">{title}</AppText>
      <AppText variant="caption">{hint}</AppText>
    </View>
  );
}

/** Liste qu'on remplit à la suite : Entrée ajoute, toucher une ligne la reprend pour la corriger. */
function Lines({ items, text, setText, onChange, render, placeholder, label, numbered, multiline, onTyping }: {
  items: string[]; text: string; setText: (t: string) => void; onChange: (items: string[]) => void; render: (line: string) => ReactNode; placeholder: string; label: string; numbered?: boolean; multiline?: boolean; onTyping: (typing: boolean) => void;
}) {
  const [editing, setEditing] = useState<number | null>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  // Deux lignes identiques restent distinctes, et une ligne garde son animation quand une autre part.
  const keys = items.map((line, i) => `${line}#${items.slice(0, i).filter((l) => l === line).length}`);

  function commit(value: string) {
    const added = lines(value);
    if (!added.length) return input.current?.focus();
    haptics.tap();
    onChange(editing === null ? [...items, ...added] : [...items.slice(0, editing), ...added, ...items.slice(editing + 1)]);
    setEditing(null);
    setText('');
  }

  useEffect(() => {
    if (editing !== null) input.current?.focus();
  }, [editing]);

  return (
    <Card style={{ padding: 0 }}>
      {items.map((line, i) => (
        <Animated.View key={keys[i]} layout={layout} entering={FadeInDown.duration(240)} exiting={FadeOut.duration(120)}
          style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line, backgroundColor: editing === i ? colors.butter : colors.clear, borderTopLeftRadius: i ? 0 : radius.lg, borderTopRightRadius: i ? 0 : radius.lg }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${i + 1} : ${line}`} accessibilityHint="Toucher pour corriger" onPress={() => { haptics.select(); setEditing(i); setText(line); }}
            style={{ flex: 1, flexDirection: 'row', gap: 12, paddingVertical: 14, paddingLeft: 16 }}>
            {numbered ? <AppText style={{ fontFamily: fonts.black, color: colors.butterInk, minWidth: 14 }}>{i + 1}</AppText> : null}
            {render(line)}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Retirer : ${line}`} onPress={() => { haptics.tap(); if (editing !== null) { setEditing(null); setText(''); } onChange(items.filter((_, k) => k !== i)); }}
            style={{ width: 46, minHeight: 50, alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} color={colors.faint} strokeWidth={2.4} />
          </Pressable>
        </Animated.View>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 10 }}>
        <View style={{ flex: 1 }}>
          <TextField ref={input} flat value={text} placeholder={placeholder} accessibilityLabel={`Ajouter : ${label}`} multiline onFocus={() => onTyping(true)} onBlur={() => onTyping(false)}
            submitBehavior="submit" returnKeyType={multiline ? 'default' : 'next'}
            onChangeText={(t) => (t.includes('\n') ? commit(t) : setText(t))} onSubmitEditing={() => text.trim() && commit(text)}
            style={{ height: undefined, minHeight: 52, maxHeight: 160, paddingTop: 15, paddingBottom: 13, lineHeight: 22 }} />
        </View>
        <PressableScale accessibilityLabel={editing === null ? `Ajouter : ${label}` : 'Valider la correction'} haptic={false} onPress={() => commit(text)} scaleTo={0.9}
          style={[{ width: 52, height: 52, borderRadius: 18, backgroundColor: text.trim() ? colors.ink : colors.line, alignItems: 'center', justifyContent: 'center' }, text.trim() ? shadow : null]}>
          {editing === null ? <Plus size={22} color={text.trim() ? colors.white : colors.muted} strokeWidth={2.6} /> : <Check size={22} color={text.trim() ? colors.white : colors.muted} strokeWidth={2.8} />}
        </PressableScale>
      </View>
    </Card>
  );
}
