import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { holdMotion, MotionContext, whenClear } from '@/components/motion';
import { colors } from '@/theme/theme';

type Props = { visible: boolean; onClose: () => void; children: ReactNode; label: string; /** Objet posé à cheval sur le bord haut, dont on donne la taille. */ crown?: { node: ReactNode; size: number } };

/**
 * La seule petite fenêtre de l'app : elle monte du bas, sans rebond, et suit le clavier.
 * Toucher à côté la ferme. Le contenu reste affiché pendant la fermeture.
 */
export function Sheet({ visible, onClose, children, label, crown }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState({ children, crown });
  if (visible && shown.children !== children) setShown({ children, crown });
  const now = visible ? { children, crown } : shown;
  const t = useSharedValue(0);

  // Si une autre fenêtre finit de se fermer, celle-ci attend son tour.
  useEffect(() => (visible && !mounted ? whenClear(() => setMounted(true)) : undefined), [mounted, visible]);
  useEffect(() => {
    if (!mounted) return;
    const duration = reduced ? 1 : visible ? 420 : 240;
    t.set(withTiming(visible ? 1 : 0, { duration, easing: visible ? Easing.out(Easing.poly(4)) : Easing.in(Easing.quad) }, (done) => {
      if (done && !visible) scheduleOnRN(setMounted, false);
    }));
  }, [mounted, reduced, t, visible]);

  useEffect(() => (mounted ? holdMotion() : undefined), [mounted]);

  const scrim = useAnimatedStyle(() => ({ opacity: t.get() }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - t.get()) * height * 0.7 }] }));
  if (!mounted) return null;

  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onClose}>
      <MotionContext.Provider value={visible}>
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.scrim }, scrim]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={onClose} style={{ flex: 1 }} />
      </Animated.View>
      <KeyboardAvoidingView pointerEvents="box-none" behavior={Platform.OS === 'android' ? undefined : 'padding'} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View accessibilityViewIsModal accessibilityLabel={label} pointerEvents="box-none" style={panel}>
          {/* Dans les limites de la fenêtre, pour que toute la surface de l'objet réponde au doigt. */}
          {now.crown ? <View pointerEvents="box-none" style={{ alignItems: 'center', zIndex: 1, marginBottom: -now.crown.size / 2 }}>{now.crown.node}</View> : null}
          <View style={{ backgroundColor: colors.bg, borderTopWidth: 1, borderColor: colors.hairline, borderTopLeftRadius: 38, borderTopRightRadius: 38, paddingHorizontal: 24, paddingTop: 30, paddingBottom: Math.max(insets.bottom, 14) + 10 }}>
            {now.crown ? <View style={{ height: now.crown.size / 2 - 20 }} /> : null}
            {now.children}
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
      </MotionContext.Provider>
    </Modal>
  );
}
