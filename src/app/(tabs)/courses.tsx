import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, useWindowDimensions, View } from 'react-native';
import { Check, Plus, Trash2, X } from 'lucide-react-native';
import Animated, { FadeIn, FadeOut, interpolateColor, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Appear, AppText, Button, PressableScale, ProgressBar, Screen, TextField } from '@/components/ui';
import { Confetti } from '@/components/Confetti';
import { Object3D } from '@/components/Object3D';
import { addItem, AISLES, clearChecked, hasItem, parseItem, remaining, removeItem, toggleItem, useCourses, type CourseItem } from '@/lib/courses';
import { haptics } from '@/lib/haptics';
import { colors, radius, springs } from '@/theme/theme';

const IDEAS = ['Tofu fumé', 'Pois chiches', 'Épinards', 'Lait d’avoine', 'Bananes', 'Riz'];
const layout = LinearTransition.duration(260);

function ItemRow({ item, first }: { item: CourseItem; first: boolean }) {
  const on = useSharedValue(item.checked ? 1 : 0);
  const pop = useSharedValue(1);
  useEffect(() => {
    on.set(withTiming(item.checked ? 1 : 0, { duration: 180 }));
  }, [item.checked, on]);
  const box = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], [colors.white, colors.green]),
    borderColor: interpolateColor(on.get(), [0, 1], [colors.faint, colors.green]),
    transform: [{ scale: pop.get() }],
  }));
  const tick = useAnimatedStyle(() => ({ opacity: on.get(), transform: [{ scale: on.get() }] }));
  const text = useAnimatedStyle(() => ({ opacity: 1 - on.get() * 0.5 }));

  return (
    <Animated.View layout={layout} entering={FadeIn.duration(240)} exiting={FadeOut.duration(150)}
      style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: first ? 0 : 1, borderColor: colors.hairline }}>
      <Pressable accessibilityRole="checkbox" aria-checked={item.checked} accessibilityLabel={item.quantity ? `${item.name}, ${item.quantity}` : item.name}
        onPress={() => {
          haptics.select();
          pop.set(withSequence(withTiming(0.78, { duration: 80 }), withSpring(1, springs.pop)));
          toggleItem(item.id);
        }}
        style={{ flex: 1, minHeight: 54, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 13 }}>
        <Animated.View style={[{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' }, box]}>
          <Animated.View style={tick}><Check size={15} color={colors.white} strokeWidth={3.6} /></Animated.View>
        </Animated.View>
        <Animated.View style={[{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }, text]}>
          <AppText variant="label" style={{ flex: 1, fontSize: 17, lineHeight: 23, textDecorationLine: item.checked ? 'line-through' : 'none' }}>{item.name}</AppText>
          {item.quantity ? <AppText variant="caption">{item.quantity}</AppText> : null}
        </Animated.View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Retirer ${item.name}`} onPress={() => { haptics.tap(); removeItem(item.id); }}
        style={{ width: 46, minHeight: 54, marginRight: -14, alignItems: 'center', justifyContent: 'center' }}>
        <X size={16} color={colors.faint} strokeWidth={2.4} />
      </Pressable>
    </Animated.View>
  );
}

/** Le sac encaisse chaque article qu'on y met. */
function Bag({ count, size }: { count: number; size: number }) {
  const squash = useSharedValue(0);
  const before = useRef(count);
  useEffect(() => {
    if (count > before.current) squash.set(withSequence(withTiming(1, { duration: 110 }), withSpring(0, { damping: 7, stiffness: 260, mass: 0.7 })));
    before.current = count;
  }, [count, squash]);
  const style = useAnimatedStyle(() => ({ transformOrigin: 'bottom', transform: [{ scaleY: 1 - squash.get() * 0.13 }, { scaleX: 1 + squash.get() * 0.09 }, { rotate: `${squash.get() * -4}deg` }] }));
  return <Animated.View style={[{ marginRight: -22, marginTop: -14 }, style]}><Object3D name="courses" size={size} /></Animated.View>;
}

export default function Courses() {
  const { width } = useWindowDimensions();
  const items = useCourses();
  const [text, setText] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const left = remaining(items);
  const done = items.length > 0 && left === 0;
  // La fête se lance quand on coche le dernier article, pas en rouvrant une liste déjà finie.
  const [party, setParty] = useState(0);
  const [wasDone, setWasDone] = useState(done);
  if (wasDone !== done) {
    setWasDone(done);
    if (done) setParty((n) => n + 1);
  }
  useEffect(() => {
    if (party) haptics.success();
  }, [party]);

  function submit() {
    // « tofu, riz, 2 citrons » : on peut dicter ou coller plusieurs articles d'un coup (mais pas couper « 1,5 kg »).
    const parsed = text.split(/,(?!\d)|\n|;/).map(parseItem).filter((i) => i.name);
    if (!parsed.length) return input.current?.focus();
    parsed.forEach((i) => addItem(i.name, i.quantity));
    haptics.tap();
    setText('');
  }

  const ideas = IDEAS.filter((i) => !hasItem(items, i));

  const status = done ? 'Tout est dans le panier.' : items.length ? `${left} ${left > 1 ? 'articles' : 'article'} à prendre` : 'Écris un article, il se range par rayon.';

  return (
    <Screen style={{ gap: 26 }}>
      <Appear style={{ flexDirection: 'row', alignItems: 'flex-end', minHeight: 150 }}>
        <View style={{ flex: 1, paddingBottom: 14 }}>
          <AppText variant="display" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>Courses</AppText>
          <AppText accessibilityLiveRegion="polite" style={{ color: colors.muted, marginTop: 4 }}>{status}</AppText>
        </View>
        <Bag count={items.length} size={width < 360 ? 116 : 172} />
        {party ? <Confetti key={party} /> : null}
      </Appear>
      {items.length ? <View style={{ marginTop: -14 }}><ProgressBar value={(items.length - left) / items.length} track={colors.line} label="Articles pris" /></View> : null}

      <Appear index={1} style={{ gap: 14 }}>
        <View>
          <TextField ref={input} value={text} onChangeText={setText} placeholder="Tofu 200 g, 2 citrons…" accessibilityLabel="Ajouter un article"
            returnKeyType="done" submitBehavior="submit" onSubmitEditing={submit} style={{ height: 62, borderRadius: 24, paddingRight: 70 }} />
          <PressableScale accessibilityLabel="Ajouter à la liste" onPress={submit} haptic={false} scaleTo={0.9}
            style={{ position: 'absolute', right: 7, top: 7, width: 48, height: 48, borderRadius: 18, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Plus size={23} color={colors.white} strokeWidth={2.6} />
          </PressableScale>
        </View>
        {items.length < 4 && ideas.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ideas.map((idea) => (
              <Animated.View key={idea} layout={layout} exiting={FadeOut.duration(120)}>
                <PressableScale accessibilityLabel={`Ajouter ${idea}`} onPress={() => addItem(idea)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 42, paddingHorizontal: 15, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line }}>
                  <Plus size={14} color={colors.green} strokeWidth={3} />
                  <AppText variant="label">{idea}</AppText>
                </PressableScale>
              </Animated.View>
            ))}
          </View>
        ) : null}
      </Appear>

      {AISLES.map((aisle) => {
        const list = items.filter((i) => i.aisle === aisle);
        if (!list.length) return null;
        return (
          <Animated.View key={aisle} layout={layout} entering={FadeIn.duration(260)} exiting={FadeOut.duration(150)} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <AppText variant="h2" accessibilityRole="header" style={{ fontSize: 21, lineHeight: 28, letterSpacing: -0.6 }}>{aisle}</AppText>
              <AppText variant="caption">{list.length - remaining(list)} / {list.length}</AppText>
            </View>
            {list.map((item, i) => <ItemRow key={item.id} item={item} first={i === 0} />)}
          </Animated.View>
        );
      })}

      {items.length > left ? (
        <Animated.View layout={layout} entering={FadeIn} exiting={FadeOut.duration(120)}>
          <Button variant="secondary" icon={Trash2} label="Retirer les articles cochés" onPress={clearChecked} />
        </Animated.View>
      ) : null}
    </Screen>
  );
}
