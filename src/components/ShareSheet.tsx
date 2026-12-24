import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { Share2 } from 'lucide-react-native';
import { AppText, Button, Sheet } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { MotionContext } from '@/components/motion';
import { colors, lift } from '@/theme/theme';

/** La carte est dessinée en 270 x 480, puis exportée en 1080 x 1920 : le format des stories. */
export const STORY = { width: 270, height: 480 };

type SceneProps = { scene: ImageSource; ink: string; headline: string; name: string; signature?: string; children: ReactNode };
type Common = { visible: boolean; onClose: () => void; title: string };
type Props = Common & (
  | SceneProps
  /** Une affiche complète, qui dessine elle-même tout son contenu. */
  | { poster: ReactNode }
);

/** Transforme un moment de l'app en image de story. On voit exactement ce qui sera partagé. */
export function ShareSheet({ visible, onClose, title, ...content }: Props) {
  const card = useRef<ComponentRef<typeof View>>(null);
  const { height } = useWindowDimensions();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const scale = Math.min(1, (height - 330) / STORY.height);

  async function share() {
    setBusy(true);
    setFailed(false);
    try {
      const uri = await captureRef(card, { format: 'png', width: 1080, height: 1920 });
      if (!(await Sharing.isAvailableAsync())) throw new Error('Partage indisponible');
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: title });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose} label={title}>
      <View style={{ alignItems: 'center', gap: 20 }}>
        <AppText variant="title" accessibilityRole="header">{title}</AppText>
        <View style={{ width: STORY.width * scale, height: STORY.height * scale }}>
          <View style={[{ width: STORY.width, height: STORY.height, borderRadius: 26, backgroundColor: colors.bg, transformOrigin: 'top left', transform: [{ scale }] }, lift]}>
            <View style={{ flex: 1, borderRadius: 26, overflow: 'hidden' }}>
              {/* Rien ne bouge pendant la capture. */}
              <MotionContext.Provider value={false}>
                <View ref={card} collapsable={false} style={{ ...STORY, backgroundColor: colors.bg }}>
                  {'poster' in content ? content.poster : <SceneCard {...content} />}
                </View>
              </MotionContext.Provider>
            </View>
          </View>
        </View>
        {failed ? <AppText variant="label" accessibilityLiveRegion="polite" style={{ color: colors.roseInk, textAlign: 'center' }}>Le partage n’a pas marché. Réessaie.</AppText> : null}
        <Button label={busy ? 'Préparation…' : 'Partager en story'} icon={Share2} disabled={busy} onPress={() => void share()} style={{ alignSelf: 'stretch' }} />
      </View>
    </Sheet>
  );
}

/** Brocco posé au même endroit que dans les décors de la carte. */
export const StoryBrocco = ({ mood, left, size = 104 }: { mood: 'joy' | 'worried' | 'wow' | 'happy'; left: number; size?: number }) => (
  <View style={{ position: 'absolute', left, top: 382 - size * 1.13 }}><Brocco mood={mood} size={size} label="" /></View>
);

function SceneCard({ scene, ink, headline, name, signature = 'Vérifié avec Brocco', children }: SceneProps) {
  return (
    <>
      <Image source={scene} style={{ position: 'absolute', width: STORY.width, height: STORY.height }} contentFit="cover" />
      <View style={{ position: 'absolute', top: 30, left: 20, right: 20, gap: 4 }}>
        <AppText variant="display" maxFontSizeMultiplier={1} adjustsFontSizeToFit numberOfLines={2} style={{ fontSize: 35, lineHeight: 37, letterSpacing: -1.5, color: ink }}>{headline}</AppText>
        <AppText variant="label" maxFontSizeMultiplier={1} numberOfLines={2} style={{ lineHeight: 18 }}>{name}</AppText>
      </View>
      {children}
      <AppText variant="label" maxFontSizeMultiplier={1} style={{ position: 'absolute', bottom: 17, left: 0, right: 0, textAlign: 'center', fontSize: 12.5 }}>{signature}</AppText>
    </>
  );
}
