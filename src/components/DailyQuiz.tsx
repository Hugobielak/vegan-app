import { useState } from 'react';
import { View } from 'react-native';
import { Bell, Check, ChevronRight } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { AppText, Button, PressableScale, Sheet } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Object3D } from '@/components/Object3D';
import { Confetti } from '@/components/Confetti';
import { answerQuiz, dayKey, dismissReminder, useHabits } from '@/lib/habits';
import { haptics } from '@/lib/haptics';
import { quizFor } from '@/lib/quiz';
import { enableReminder, remindersSupported, syncReminders } from '@/lib/reminders';
import { colors, fonts, springs } from '@/theme/theme';

/** Le défi du jour tient en une ligne ; la question s'ouvre dans une fenêtre. Dix secondes par jour. */
export function DailyQuiz() {
  const { lastQuiz } = useHabits();
  const [open, setOpen] = useState(false);
  const quiz = quizFor();
  const played = lastQuiz?.day === dayKey();
  const text = played ? 'Fait, à demain' : `${quiz.name}, vegan ou pas\u00A0?`;
  return (
    <>
      <PressableScale accessibilityLabel={`Défi du jour. ${text}`} onPress={() => setOpen(true)} scaleTo={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60 }}>
        <View style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
          {played ? (
            <Animated.View entering={ZoomIn.springify().damping(springs.pop.damping).stiffness(springs.pop.stiffness)} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.greenBg, alignItems: 'center', justifyContent: 'center' }}>
              <Check size={18} color={colors.white} strokeWidth={3.4} />
            </Animated.View>
          ) : <Object3D name="question" size={68} />}
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="h2" style={{ fontSize: 17, lineHeight: 23 }}>Défi du jour</AppText>
          <AppText variant="caption" numberOfLines={1}>{text}</AppText>
        </View>
        <ChevronRight size={20} color={colors.faint} strokeWidth={2.4} />
      </PressableScale>
      <Sheet visible={open} onClose={() => setOpen(false)} label="Défi du jour"><Question onClose={() => setOpen(false)} /></Sheet>
    </>
  );
}

function Question({ onClose }: { onClose: () => void }) {
  const { lastQuiz, reminder, reminderAsked } = useHabits();
  const [justPlayed, setJustPlayed] = useState(false);
  const [refused, setRefused] = useState(false);
  const quiz = quizFor();
  const answer = lastQuiz?.day === dayKey() ? lastQuiz : null;

  function play(saidVegan: boolean) {
    const right = saidVegan === quiz.vegan;
    if (right) haptics.success();
    else haptics.warning();
    setJustPlayed(true);
    answerQuiz(saidVegan, right);
    void syncReminders();
  }

  if (!answer) {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ marginTop: -110 }}><Object3D name="question" size={190} /></View>
        <AppText variant="display" accessibilityRole="header" style={{ textAlign: 'center', fontSize: 34, lineHeight: 38 }}>{quiz.name}, vegan ou pas{'\u00A0'}?</AppText>
        <View style={{ flexDirection: 'row', alignSelf: 'stretch', gap: 10, marginTop: 28 }}>
          {([[true, 'Vegan', colors.greenBg], [false, 'Pas vegan', colors.roseBg]] as const).map(([value, label, bg]) => (
            <PressableScale key={label} haptic={false} onPress={() => play(value)} style={{ flex: 1, height: 62, borderRadius: 22, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
              <AppText variant="label" style={{ fontSize: 16.5, lineHeight: 22, color: colors.white }}>{label}</AppText>
            </PressableScale>
          ))}
        </View>
      </View>
    );
  }

  const offer = remindersSupported && justPlayed && !reminder && !reminderAsked;
  return (
    <Animated.View entering={justPlayed ? FadeIn.duration(280) : undefined}>
      <View style={{ alignItems: 'center', marginTop: -128 }}><Brocco mood={answer.right ? 'joy' : 'happy'} size={150} label="" playful /></View>
      <AppText variant="display" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>{answer.right ? 'Bien vu\u00A0!' : 'Raté\u00A0!'}</AppText>
      <AppText style={{ textAlign: 'center', fontSize: 16, lineHeight: 24, marginTop: 8 }}><AppText style={{ fontFamily: fonts.black, fontSize: 16 }}>{quiz.name}{'\u00A0'}: {quiz.vegan ? 'vegan' : 'pas vegan'}.</AppText> {quiz.why}</AppText>
      <View style={{ marginTop: 26, gap: 10 }}>
        {refused ? <AppText variant="caption" style={{ textAlign: 'center' }}>Les notifications sont bloquées. Tu peux les activer dans les réglages du téléphone.</AppText> : null}
        {offer && !refused ? (
          <Animated.View entering={FadeInDown.delay(500).duration(320)} style={{ gap: 10 }}>
            <Button label="Me rappeler demain" icon={Bell} onPress={async () => setRefused(!(await enableReminder('18:30')))} />
            <Button label="Non merci" variant="secondary" onPress={() => { dismissReminder(); onClose(); }} />
          </Animated.View>
        ) : <Button label="Continuer" onPress={onClose} />}
      </View>
      {justPlayed && answer.right ? <Confetti delay={200} /> : null}
    </Animated.View>
  );
}
