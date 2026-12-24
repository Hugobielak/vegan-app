import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Check, Plus, Trash2, X } from 'lucide-react-native';
import Animated, { FadeIn, FadeOut, interpolateColor, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Appear, AppText, Button, Card, PressableScale, ProgressBar, Screen, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Confetti } from '@/components/Confetti';
import { addItem, AISLES, clearChecked, hasItem, parseItem, remaining, removeItem, toggleItem, useCourses, type CourseItem } from '@/lib/courses';
import { haptics } from '@/lib/haptics';
import { colors, radius, shadow, springs } from '@/theme/theme';

const IDEAS = ['Tofu fumé', 'Pois chiches', 'Épinards', 'Lait d’avoine', 'Bananes', 'Riz'];
const layout = LinearTransition.springify().damping(20).stiffness(210);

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
      style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: first ? 0 : 1, borderColor: colors.line }}>
      <Pressable accessibilityRole="checkbox" aria-checked={item.checked} accessibilityLabel={item.quantity ? `${item.name}, ${item.quantity}` : item.name}
        onPress={() => {
          haptics.select();
          pop.set(withSequence(withTiming(0.78, { duration: 80 }), withSpring(1, springs.pop)));
          toggleItem(item.id);
        }}
        style={{ flex: 1, minHeight: 54, paddingVertical: 10, paddingLeft: 16, flexDirection: 'row', alignItems: 'center', gap: 13 }}>
        <Animated.View style={[{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' }, box]}>
          <Animated.View style={tick}><Check size={15} color={colors.white} strokeWidth={3.6} /></Animated.View>
        </Animated.View>
        <Animated.View style={[{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }, text]}>
          <AppText variant="label" style={{ flex: 1, fontSize: 15.5, lineHeight: 21, textDecorationLine: item.checked ? 'line-through' : 'none' }}>{item.name}</AppText>
          {item.quantity ? <AppText variant="caption">{item.quantity}</AppText> : null}
        </Animated.View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Retirer ${item.name}`} onPress={() => { haptics.tap(); removeItem(item.id); }}
        style={{ width: 46, minHeight: 54, alignItems: 'center', justifyContent: 'center' }}>
        <X size={16} color={colors.faint} strokeWidth={2.4} />
      </Pressable>
    </Animated.View>
  );
}

export default function Courses() {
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

  return (
    <Screen>
      <Appear><AppText variant="title" style={{ fontSize: 30, lineHeight: 38 }}>Courses</AppText></Appear>

      <Appear index={1}>
        <Card tone="matcha" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: radius.xl, paddingVertical: 18 }}>
          <Brocco mood={done ? 'joy' : items.length ? 'happy' : 'wave'} size={78} label="" playful />
          <View style={{ flex: 1, gap: 9 }}>
            <AppText variant="label" style={{ fontSize: 16, lineHeight: 22 }}>
              {done ? 'Tout est dans le panier\u00A0!' : items.length ? (left < items.length ? 'Ta liste avance bien' : 'Prêt pour les courses') : 'Ta liste est vide'}
            </AppText>
            {items.length ? <ProgressBar value={(items.length - left) / items.length} label="Articles pris" /> : null}
            <AppText variant="caption" style={{ color: colors.green }}>
              {items.length ? (done ? `${items.length} sur ${items.length}` : `${left} restant${left > 1 ? 's' : ''} sur ${items.length}`) : 'Écris un article, je le range par rayon.'}
            </AppText>
          </View>
          {party ? <Confetti key={party} /> : null}
        </Card>
      </Appear>

      <Appear index={2} style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <TextField ref={input} value={text} onChangeText={setText} placeholder="Tofu 200 g, 2 citrons…" accessibilityLabel="Ajouter un article"
              returnKeyType="done" submitBehavior="submit" onSubmitEditing={submit} />
          </View>
          <PressableScale accessibilityLabel="Ajouter à la liste" onPress={submit} haptic={false} scaleTo={0.9}
            style={[{ width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }, shadow]}>
            <Plus size={24} color={colors.white} strokeWidth={2.6} />
          </PressableScale>
        </View>
        {items.length < 4 && ideas.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ideas.map((idea) => (
              <Animated.View key={idea} layout={layout} exiting={FadeOut.duration(120)}>
                <PressableScale accessibilityLabel={`Ajouter ${idea}`} onPress={() => addItem(idea)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 5, height: 40, paddingHorizontal: 13, borderRadius: radius.pill, backgroundColor: colors.butter }}>
                  <Plus size={14} color={colors.butterInk} strokeWidth={3} />
                  <AppText variant="label" style={{ color: colors.butterInk }}>{idea}</AppText>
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
          <Animated.View key={aisle} layout={layout} entering={FadeIn.duration(260)} exiting={FadeOut.duration(150)} style={{ gap: 9 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 }}>
              <AppText variant="label" accessibilityRole="header" style={{ fontSize: 16 }}>{aisle}</AppText>
              <AppText variant="caption">{list.length - remaining(list)} / {list.length}</AppText>
            </View>
            <Card style={{ padding: 0 }}>
              {list.map((item, i) => <ItemRow key={item.id} item={item} first={i === 0} />)}
            </Card>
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
