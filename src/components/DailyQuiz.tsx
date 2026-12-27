import { useState } from 'react';
import { View } from 'react-native';
import { Bell } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { AppText, Button, PressableScale, Sheet } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Object3D } from '@/components/Object3D';
import { Confetti } from '@/components/Confetti';
import { HomeTile, type TilePhoto } from '@/components/HomeTile';
import { answerQuiz, dayKey, dismissReminder, useHabits } from '@/lib/habits';
import { haptics } from '@/lib/haptics';
import { quizFor } from '@/lib/quiz';
import { enableReminder, remindersSupported, syncReminders } from '@/lib/reminders';
import { colors, fonts } from '@/theme/theme';

const PHOTOS: TilePhoto[] = [{ name: 'citron', style: { width: 150, height: 150, right: -34, top: -34 } }];

/** Le défi du jour tient dans une tuile ; la question s'ouvre dans une fenêtre. Dix secondes par jour. */
export function DailyQuiz() {
  const { lastQuiz } = useHabits();
  const [open, setOpen] = useState(false);
  const quiz = quizFor();
  const played = lastQuiz?.day === dayKey();
  const text = played ? 'Fait, à demain' : `${quiz.name}, vegan ou pas\u00A0?`;
  return (
    <>
      <HomeTile title="Défi du jour" text={text} label={`Défi du jour. ${text}`} done={played} photos={PHOTOS} onPress={() => setOpen(true)} />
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
