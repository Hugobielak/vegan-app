import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Bell } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { AppText, Button, PressableScale } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { Object3D } from '@/components/Object3D';
import { Confetti } from '@/components/Confetti';
import { answerQuiz, dayKey, dismissReminder, useHabits } from '@/lib/habits';
import { haptics } from '@/lib/haptics';
import { quizFor } from '@/lib/quiz';
import { enableReminder, remindersSupported, syncReminders } from '@/lib/reminders';
import { colors, fonts, radius } from '@/theme/theme';

/** Le défi du jour : une question, deux boutons, une chose apprise. Dix secondes par jour. */
export function DailyQuiz() {
  const { width } = useWindowDimensions();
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
      <View style={{ borderRadius: 36, backgroundColor: colors.lav, padding: 24, paddingTop: 26, gap: 26, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: -46, top: -34, transform: [{ rotate: '10deg' }] }}><Object3D name="question" size={214} /></View>
        <View style={{ paddingRight: 104, gap: 8 }}>
          <AppText variant="label" style={{ color: colors.lavInk }}>Le défi du jour</AppText>
          <AppText variant="title" style={{ fontSize: width < 360 ? 22 : 27, lineHeight: width < 360 ? 26 : 31 }}>{quiz.name}, vegan ou pas{'\u00A0'}?</AppText>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {([[true, 'Vegan', colors.green], [false, 'Pas vegan', colors.ink]] as const).map(([value, label, bg]) => (
            <PressableScale key={label} haptic={false} onPress={() => play(value)} style={{ flex: 1, height: 58, borderRadius: 29, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
              <AppText variant="label" style={{ fontSize: 16.5, lineHeight: 22, color: colors.white }}>{label}</AppText>
            </PressableScale>
          ))}
        </View>
      </View>
    );
  }

  const offer = remindersSupported && justPlayed && !reminder && !reminderAsked;
  return (
    <Animated.View entering={justPlayed ? FadeIn.duration(320) : undefined}>
      <View style={{ borderRadius: radius.xl, padding: 24, gap: 14, backgroundColor: answer.right ? colors.matcha : colors.butter }}>
        <View style={{ position: 'absolute', right: 8, top: -26 }}><Brocco mood={answer.right ? 'joy' : 'happy'} size={118} label="" playful /></View>
        <View accessibilityLiveRegion="polite" style={{ paddingRight: 112, gap: 6, minHeight: 84 }}>
          <AppText variant="label" style={{ color: answer.right ? colors.green : colors.butterInk }}>Le défi du jour</AppText>
          <AppText variant="title" style={{ fontSize: 30, lineHeight: 34, letterSpacing: -1.1 }}>{answer.right ? 'Bien vu\u00A0!' : 'Raté\u00A0!'}</AppText>
        </View>
        <AppText style={{ lineHeight: 23 }}><AppText style={{ fontFamily: fonts.black }}>{quiz.name}{'\u00A0'}: {quiz.vegan ? 'vegan' : 'pas vegan'}.</AppText> {quiz.why}</AppText>
        {offer ? (
          <Animated.View entering={FadeInDown.delay(900)} style={{ gap: 10 }}>
            {refused ? (
              <AppText variant="caption">Les notifications sont bloquées. Tu peux les activer dans les réglages du téléphone.</AppText>
            ) : (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button label="Me rappeler demain" icon={Bell} style={{ flex: 1, height: 50 }} onPress={async () => setRefused(!(await enableReminder('18:30')))} />
                <Button label="Non merci" variant="secondary" style={{ height: 50, paddingHorizontal: 16 }} onPress={dismissReminder} />
              </View>
            )}
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn}><AppText variant="caption">Nouveau défi demain.</AppText></Animated.View>
        )}
        {justPlayed && answer.right ? <Confetti delay={260} /> : null}
      </View>
    </Animated.View>
  );
}
