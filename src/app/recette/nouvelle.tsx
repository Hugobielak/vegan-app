import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Camera, Check, Images, Link, Plus, Share2, Timer, X } from 'lucide-react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, interpolateColor, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Appear, AppText, Button, IconButton, PressableScale, Sheet, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { VeganPoster } from '@/components/recettes/Posters';
import { Stepper } from '@/components/recettes/Stepper';
import { ShareSheet } from '@/components/ShareSheet';
import { clock } from '@/lib/cooking';
import { importRecipe, siteOf, type Imported, type ImportProblem } from '@/lib/importRecipe';
import { haptics } from '@/lib/haptics';
import { createStore } from '@/lib/store';
import { deletePhoto, keepPhoto, photoSource } from '@/lib/photos';
import { findTimer, formatAmount, parseIngredient, writeIngredient } from '@/lib/quantities';
import { duration, findRecipe, removeMine, saveMine, useCarnet, type Recipe } from '@/lib/recipes';
import { veganSwap } from '@/lib/veganCheck';
import { swapsOf, toAdapt, veganize } from '@/lib/veganize';
import { colors, fonts, lift, radius } from '@/theme/theme';

/** Ce qu'on tape, gardé tel quel : quantités et minuteurs sont relus à l'affichage. */
type Draft = { title: string; photo: string | null; minutes: number; servings: number; ingredients: string[]; steps: string[]; link?: string };
const BLANK: Draft = { title: '', photo: null, minutes: 30, servings: 2, ingredients: [], steps: [] };
const draftStore = createStore<Draft>('brouillon.v1', BLANK);
const layout = LinearTransition.duration(280).easing(Easing.out(Easing.cubic));

const fromRecipe = (r: Recipe): Draft => ({
  title: r.title, photo: typeof r.photo === 'string' ? r.photo : null, minutes: r.minutes ?? 30, servings: r.servings,
  ingredients: r.ingredients.map(writeIngredient), steps: r.steps.map((s) => s.text), link: r.link,
});
const isBlank = (d: Draft) => !d.title && !d.photo && !d.ingredients.length && !d.steps.length;
const close = () => (router.canGoBack() ? router.back() : router.replace('/carnet'));

/** Découpe un texte collé en lignes, sans les puces ni les numéros. */
const lines = (text: string) => text.split(/\n+/).map((l) => l.replace(/^\s*(?:[-•*·]|(?:étape\s*)?\d+\s*[.):](?!\d))\s*/i, '').trim()).filter(Boolean);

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
  const [sheet, setSheet] = useState<'supprimer' | 'veganiser' | 'camera' | 'photo' | null>(null);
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
    try {
      if (from === 'library') return await applyPhoto(await ImagePicker.launchImageLibraryAsync(options));
      const { granted } = await ImagePicker.requestCameraPermissionsAsync();
      if (!granted) return setSheet('camera');
      return await applyPhoto(await ImagePicker.launchCameraAsync(options));
    } catch {
      setError('La photo n’a pas pu être ouverte. Réessaie.');
    }
  }

  /** iPhone n'ouvre l'appareil photo qu'une fois notre fenêtre refermée. */
  function photoFrom(from: 'camera' | 'library') {
    setSheet(null);
    setTimeout(() => void pick(from), 340);
  }

  /** Remplit la fiche avec la recette du site. La photo suit si elle se télécharge. */
  async function fill(found: Imported) {
    const photo = found.image ? await keepPhoto(found.image).catch(() => null) : null;
    const next: Draft = { title: found.title.slice(0, 80), photo, minutes: Math.min(300, Math.max(5, found.minutes ?? 30)), servings: found.servings ?? 4, ingredients: found.ingredients, steps: found.steps, link: found.link };
    if (!swapsOf(next.ingredients).length) {
      haptics.success();
      return change(next);
    }
    // Pas besoin de demander : la recette arrive déjà vegan, et l'original reste à portée de main.
    replaceAll(next);
    setSheet('veganiser');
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
      ingredients: ingredients.map(parseIngredient), steps: steps.map((text) => ({ text, seconds: findTimer(text) })), link: draft.link,
    }, edited?.id);
    haptics.success();
    if (edited) return close();
    draftStore.set(BLANK);
    router.replace({ pathname: '/recette/[id]', params: { id: saved } });
  }

  function remove() {
    if (!edited) return;
    setSheet(null);
    router.dismissTo('/carnet');
    removeMine(edited.id);
  }

  const onTyping = (typing: boolean) => { place.current.typing = typing; };
  const swaps = swapsOf(draft.ingredients);
  // Les remplacements défilent d'abord sous les yeux, puis la recette change.
  const [turning, setTurning] = useState<{ from: string; to: string }[] | null>(null);
  const [original, setOriginal] = useState<Draft | null>(null);
  function replaceAll(from: Draft) {
    haptics.success();
    setOriginal(from);
    setTurning(swapsOf(from.ingredients));
    change(veganize(from));
  }

  // L'affiche s'ouvre quand la première fenêtre est refermée : iPhone n'en montre qu'une à la fois.
  const [sharing, setSharing] = useState<{ from: string; to: string }[]>([]);
  const [shareOpen, setShareOpen] = useState(false);
  const closeVegan = () => {
    setSheet(null);
    setTurning(null);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'android' ? 'height' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 20, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon={X} label="Fermer" onPress={close} />
        {restored ? (
          <PressableScale onPress={() => { if (draft.photo) deletePhoto(draft.photo); change(BLANK); setRestored(false); }} hitSlop={10}>
            <AppText variant="label" style={{ color: colors.muted }}>Brouillon retrouvé. <AppText variant="label" style={{ color: colors.green }}>Repartir de zéro</AppText></AppText>
          </PressableScale>
        ) : null}
      </View>

      <ScrollView ref={scroll} scrollEventThrottle={32} onScroll={(e) => { place.current.y = e.nativeEvent.contentOffset.y; }}
        onContentSizeChange={(_, h) => {
          const grown = h - place.current.height;
          place.current.height = h;
          if (place.current.typing && grown > 0) scroll.current?.scrollTo({ y: place.current.y + grown, animated: true });
        }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 4, gap: 26, paddingBottom: 34 }}>
        <Appear style={{ gap: 18 }}>
          <AppText variant="display" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 36, lineHeight: 42 }}>{edited ? 'Modifier' : 'Nouvelle recette'}</AppText>
          {edited ? null : draft.link ? (
            <AppText accessibilityLiveRegion="polite" style={{ color: colors.muted }}>Importée de {siteOf(draft.link)}. Relis, corrige, puis enregistre.</AppText>
          ) : isBlank(draft) ? <LinkField onImport={fill} /> : null}
          {draft.photo ? (
            <Animated.View entering={FadeIn.duration(300)} style={[{ borderRadius: radius.xl, backgroundColor: colors.line }, lift]}>
              <Image source={photoSource(draft.photo)} style={{ height: 300, borderRadius: radius.xl }} contentFit="cover" transition={200} accessibilityLabel="Photo de ta recette" />
              <View style={{ position: 'absolute', right: 14, bottom: 14, flexDirection: 'row', gap: 8 }}>
                <IconButton icon={Images} label="Changer la photo" bg={colors.bar} onPress={() => pick('library')} />
                <IconButton icon={Camera} label="Reprendre une photo" bg={colors.bar} onPress={() => pick('camera')} />
              </View>
            </Animated.View>
          ) : null}
        </Appear>

        <Appear index={1} style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {draft.photo ? null : (
              <PressableScale accessibilityLabel="Ajouter une photo" onPress={() => setSheet('photo')} scaleTo={0.92} style={{ width: 62, height: 62, borderRadius: 24, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
                <Camera size={23} color={colors.ink} strokeWidth={2.3} />
              </PressableScale>
            )}
            <View style={{ flex: 1 }}><TextField ref={title} accessibilityLabel="Nom de la recette" value={draft.title} onChangeText={(t) => change({ title: t })} placeholder="Nom de la recette" maxLength={80} returnKeyType="done" style={{ height: 62, borderRadius: 24, fontSize: 18, fontFamily: fonts.heavy }} /></View>
          </View>
          <View>
            <Row label="Temps total"><Stepper value={draft.minutes} onChange={(minutes) => change({ minutes })} min={5} max={300} step={5} label="Temps total" format={duration} valueWidth={76} /></Row>
            <View style={{ height: 1, backgroundColor: colors.hairline }} />
            <Row label="Portions"><Stepper value={draft.servings} onChange={(servings) => change({ servings })} max={24} label="Portions" valueWidth={76} /></Row>
          </View>
        </Appear>

        <Appear index={3} style={{ gap: 10 }}>
          <Header title="Ingrédients" hint="Un par ligne, ou colle toute la liste" />
          {original ? (
            <PressableScale onPress={() => { change({ title: original.title, ingredients: original.ingredients, steps: original.steps }); setOriginal(null); }} hitSlop={10}>
              <AppText variant="label" style={{ color: colors.muted, lineHeight: 20 }}>Brocco a tout remplacé. <AppText variant="label" style={{ color: colors.green }}>Remettre l’original</AppText></AppText>
            </PressableScale>
          ) : null}
          {swaps.length ? (
            <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(120)} layout={layout}>
              <PressableScale accessibilityLabel={`${swaps.length} ingrédient${swaps.length > 1 ? 's' : ''} à remplacer. Voir les idées de Brocco`} onPress={() => setSheet('veganiser')} scaleTo={0.98}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Brocco mood="worried" size={62} label="" />
                <View style={{ flex: 1 }}>
                  <AppText variant="h2" style={{ fontSize: 17, lineHeight: 22 }}>{swaps.length > 1 ? `${swaps.length} ingrédients à remplacer` : 'Un ingrédient à remplacer'}</AppText>
                  <AppText variant="label" style={{ color: colors.green }}>Voir les idées de Brocco</AppText>
                </View>
                <ArrowRight size={20} color={colors.green} strokeWidth={2.6} />
              </PressableScale>
            </Animated.View>
          ) : null}
          <Lines onTyping={onTyping} items={draft.ingredients} text={ingredient} setText={setIngredient} onChange={(ingredients) => change({ ingredients })} placeholder="200 g de lentilles" label="Ingrédient"
            render={(line) => {
              const i = parseIngredient(line);
              const swap = veganSwap(i.name);
              return (
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <AppText variant="label" style={{ flex: 1, fontSize: 16.5, lineHeight: 22 }}>{i.name}</AppText>
                    <AppText variant="label" style={{ fontSize: 15.5, lineHeight: 22, color: colors.muted }}>{formatAmount(i)}</AppText>
                  </View>
                  {swap ? (
                    <AppText variant="caption" style={{ color: colors.roseInk }}>Pas vegan</AppText>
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
              const adapt = toAdapt(line);
              return (
                <View style={{ flex: 1, gap: 6 }}>
                  <AppText style={{ fontSize: 16.5, lineHeight: 24 }}>{line}</AppText>
                  {adapt ? <AppText variant="caption" style={{ color: colors.roseInk }}>À adapter sans {adapt}</AppText> : null}
                  {seconds ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Timer size={15} color={colors.muted} strokeWidth={2.5} />
                      <AppText variant="label" style={{ color: colors.muted }}>{clock(seconds)}</AppText>
                    </View>
                  ) : null}
                </View>
              );
            }} />
        </Appear>

        {edited ? (
          <PressableScale onPress={() => setSheet('supprimer')} hitSlop={10} style={{ alignSelf: 'center', padding: 10 }}><AppText variant="label" style={{ fontSize: 15.5, color: colors.roseInk }}>Supprimer la recette</AppText></PressableScale>
        ) : null}
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12) + 4, gap: 8, backgroundColor: colors.bg, borderTopWidth: 1, borderColor: colors.hairline }}>
        {error ? <Animated.View entering={FadeInDown.duration(200)} accessibilityLiveRegion="assertive"><AppText variant="label" style={{ color: colors.roseInk, textAlign: 'center' }}>{error}</AppText></Animated.View> : null}
        <Animated.View style={shaking}><Button label="Enregistrer" haptic={false} onPress={save} /></Animated.View>
      </View>

      <Sheet visible={sheet === 'veganiser'} onClose={closeVegan} label="Ingrédients à remplacer">
        {turning ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -60, height: 160 }}><Confetti delay={turning.length * 260} /></View> : null}
        <View style={{ marginTop: -146 }}><Brocco mood={turning ? 'joy' : 'worried'} size={176} label="" /></View>
        <AppText key={turning ? 'fait' : 'avant'} variant="display" accessibilityLiveRegion="polite">{turning ? 'Véganisée\u00A0!' : 'On véganise\u00A0?'}</AppText>
        <View style={{ marginTop: 14 }}>
          {(turning ?? swaps).map((w, i) => <SwapRow key={i} from={w.from} to={w.to} index={i} done={!!turning} />)}
        </View>
        <View style={{ gap: 10, marginTop: 20 }}>
          {turning ? (
            <>
              <Button label="Partager l’avant-après" icon={Share2} onPress={() => { setSharing(turning); closeVegan(); setTimeout(() => setShareOpen(true), 340); }} />
              <Button variant="secondary" label="Voir ma recette" onPress={closeVegan} />
            </>
          ) : (
            <>
              <Button label="Tout remplacer" haptic={false} onPress={() => replaceAll(draft)} />
              <Button variant="secondary" label="Garder ma version" onPress={closeVegan} />
            </>
          )}
        </View>
      </Sheet>

      <ShareSheet visible={shareOpen} onClose={() => setShareOpen(false)} title="Ta recette en affiche" poster={<VeganPoster title={draft.title.trim()} swaps={sharing} />} />

      <Sheet visible={sheet === 'supprimer'} onClose={() => setSheet(null)} label="Supprimer la recette">
        <AppText variant="display" style={{ fontSize: 36, lineHeight: 39, letterSpacing: -1.5 }}>{'Supprimer cette recette\u00A0?'}</AppText>
        <AppText style={{ color: colors.muted, fontSize: 16, lineHeight: 23, marginTop: 8 }}>« {edited?.title} » et sa photo disparaîtront du carnet. On ne pourra pas revenir en arrière.</AppText>
        <View style={{ gap: 10, marginTop: 24 }}>
          <Button label="Garder la recette" onPress={() => setSheet(null)} />
          <Button variant="secondary" label="Supprimer" onPress={remove} />
        </View>
      </Sheet>

      <Sheet visible={sheet === 'photo'} onClose={() => setSheet(null)} label="Ajouter une photo">
        <View style={{ gap: 10 }}>
          <Button icon={Camera} label="Prendre une photo" onPress={() => photoFrom('camera')} />
          <Button variant="secondary" icon={Images} label="Choisir dans mes photos" onPress={() => photoFrom('library')} />
        </View>
      </Sheet>

      <Sheet visible={sheet === 'camera'} onClose={() => setSheet(null)} label="Appareil photo">
        <AppText variant="display" style={{ fontSize: 36, lineHeight: 39, letterSpacing: -1.5 }}>L’appareil photo est bloqué</AppText>
        <AppText style={{ color: colors.muted, fontSize: 16, lineHeight: 23, marginTop: 8 }}>Autorise-le dans les réglages du téléphone, ou choisis une photo que tu as déjà.</AppText>
        <View style={{ gap: 10, marginTop: 24 }}>
          <Button label="Ouvrir les réglages" onPress={() => { setSheet(null); void Linking.openSettings(); }} />
          <Button variant="secondary" label="Plus tard" onPress={() => setSheet(null)} />
        </View>
      </Sheet>
    </KeyboardAvoidingView>
  );
}

const PROBLEMS: Record<ImportProblem, string> = {
  lien: 'Ce n’est pas un lien. Copie l’adresse de la page de la recette.',
  video: 'Les vidéos ne se lisent pas encore. Colle le lien d’un site de recettes.',
  reseau: 'Le site ne répond pas ou refuse la lecture. Réessaie, ou recopie la recette.',
  absente: 'Aucune recette lisible sur cette page. Vérifie que le lien mène bien à une recette.',
};

/** Colle le lien d'un site : la fiche se remplit toute seule. */
function LinkField({ onImport }: { onImport: (found: Imported) => Promise<void> }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<ImportProblem | null>(null);
  async function go() {
    if (busy || !text.trim()) return;
    setBusy(true);
    setProblem(null);
    const found = await importRecipe(text);
    if (typeof found === 'string') {
      haptics.warning();
      setProblem(found);
      setBusy(false);
    } else await onImport(found);
  }
  return (
    <View style={{ gap: 8 }}>
      <View>
        <TextField value={text} onChangeText={(t) => { setText(t); setProblem(null); }} placeholder="Colle le lien d’une recette" accessibilityLabel="Lien d’une recette à importer" autoCapitalize="none" autoCorrect={false} keyboardType="url" returnKeyType="go" editable={!busy} onSubmitEditing={go}
          style={{ height: 62, borderRadius: 24, paddingLeft: 50, paddingRight: 68 }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 19, top: 21 }}><Link size={20} color={colors.muted} strokeWidth={2.5} /></View>
        <PressableScale accessibilityLabel="Importer la recette" onPress={go} disabled={busy} scaleTo={0.9}
          style={{ position: 'absolute', right: 7, top: 7, width: 48, height: 48, borderRadius: 18, backgroundColor: text.trim() ? colors.strong : colors.line, alignItems: 'center', justifyContent: 'center' }}>
          {busy ? <ActivityIndicator color={colors.onStrong} /> : <ArrowRight size={22} color={text.trim() ? colors.onStrong : colors.muted} strokeWidth={2.6} />}
        </PressableScale>
      </View>
      {problem ? <Animated.View entering={FadeInDown.duration(200)} accessibilityLiveRegion="assertive"><AppText variant="label" style={{ color: colors.roseInk, lineHeight: 20 }}>{PROBLEMS[problem]}</AppText></Animated.View> : null}
    </View>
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
      <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 25, lineHeight: 31, letterSpacing: -0.8 }}>{title}</AppText>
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
    <View>
      {items.map((line, i) => (
        <Animated.View key={keys[i]} layout={layout} entering={FadeInDown.duration(240)} exiting={FadeOut.duration(120)}
          style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.hairline, opacity: editing === i ? 0.4 : 1 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${i + 1} : ${line}`} accessibilityHint="Toucher pour corriger" onPress={() => { haptics.select(); setEditing(i); setText(line); }}
            style={{ flex: 1, flexDirection: 'row', gap: 12, paddingVertical: 15 }}>
            {numbered ? <AppText style={{ fontFamily: fonts.black, fontSize: 25, lineHeight: 27, letterSpacing: -0.9, color: colors.green, minWidth: 24 }}>{i + 1}</AppText> : null}
            {render(line)}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Retirer : ${line}`} onPress={() => { haptics.tap(); if (editing !== null) { setEditing(null); setText(''); } onChange(items.filter((_, k) => k !== i)); }}
            style={{ width: 40, marginRight: -10, minHeight: 50, alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} color={colors.faint} strokeWidth={2.4} />
          </Pressable>
        </Animated.View>
      ))}
      <View style={{ marginTop: 14 }}>
        <TextField ref={input} value={text} placeholder={placeholder} accessibilityLabel={`Ajouter : ${label}`} multiline onFocus={() => onTyping(true)} onBlur={() => onTyping(false)}
          submitBehavior="submit" returnKeyType={multiline ? 'default' : 'next'}
          onChangeText={(t) => (t.includes('\n') ? commit(t) : setText(t))} onSubmitEditing={() => text.trim() && commit(text)}
          style={{ height: undefined, minHeight: 62, maxHeight: 170, borderRadius: 24, paddingTop: 19, paddingBottom: 17, paddingRight: 68, lineHeight: 22 }} />
        <PressableScale accessibilityLabel={editing === null ? `Ajouter : ${label}` : 'Valider la correction'} haptic={false} onPress={() => commit(text)} scaleTo={0.9}
          style={{ position: 'absolute', right: 7, bottom: 7, width: 48, height: 48, borderRadius: 18, backgroundColor: text.trim() ? colors.strong : colors.line, alignItems: 'center', justifyContent: 'center' }}>
          {editing === null ? <Plus size={23} color={text.trim() ? colors.onStrong : colors.muted} strokeWidth={2.6} /> : <Check size={23} color={text.trim() ? colors.onStrong : colors.muted} strokeWidth={2.8} />}
        </PressableScale>
      </View>
    </View>
  );
}

/** L'ingrédient d'origine se barre, son remplaçant arrive avec un tour sur lui-même. */
function SwapRow({ from, to, index, done }: { from: string; to: string; index: number; done: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(done ? withDelay(120 + index * 260, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })) : 0);
  }, [done, index, t]);
  const line = useAnimatedStyle(() => ({ transformOrigin: 'left', transform: [{ scaleX: t.get() }] }));
  const old = useAnimatedStyle(() => ({ opacity: 1 - t.get() * 0.45 }));
  const next = useAnimatedStyle(() => ({
    color: interpolateColor(t.get(), [0, 1], [colors.ink, colors.green]),
    transformOrigin: 'left',
    transform: [{ scale: 1 + Math.sin(t.get() * Math.PI) * 0.12 }],
  }));
  return (
    <View accessible accessibilityLabel={`${from} devient ${to}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, borderTopWidth: index ? 1 : 0, borderColor: colors.hairline }}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <Animated.View style={old}>
          <AppText variant="label" numberOfLines={2} style={{ fontSize: 16.5, lineHeight: 22 }}>{from}</AppText>
          <Animated.View style={[{ position: 'absolute', left: -3, right: -3, top: 11, height: 2.5, borderRadius: 2, backgroundColor: colors.roseInk }, line]} />
        </Animated.View>
      </View>
      <Animated.Text numberOfLines={2} style={[{ flex: 1.2, fontFamily: fonts.black, fontSize: 19, lineHeight: 24, letterSpacing: -0.4 }, next]}>{to}</Animated.Text>
    </View>
  );
}
