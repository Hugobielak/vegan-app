import { View } from 'react-native';
import { AppText, Card, Screen } from '@/components/ui';
import { Brocco, type BroccoMood } from '@/components/Brocco';

/** Écran provisoire : titre + carte Brocco. Remplacé aux étapes suivantes. */
export function Placeholder({ title, text, mood = 'wave' }: { title: string; text: string; mood?: BroccoMood }) {
  return (
    <Screen>
      <AppText variant="title">{title}</AppText>
      <Card tone="matcha" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Brocco mood={mood} size={64} label="" />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="label" style={{ fontSize: 15.5 }}>Bientôt ici</AppText>
          <AppText variant="caption" style={{ color: '#2F6B45' }}>{text}</AppText>
        </View>
      </Card>
    </Screen>
  );
}
