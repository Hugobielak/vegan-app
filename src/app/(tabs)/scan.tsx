import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, ScrollView, useWindowDimensions, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { Easing, FadeIn, FadeInDown, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, Flashlight, FlashlightOff, Keyboard, Search, X } from 'lucide-react-native';
import { AppText, Button, Card, Chip, IconButton, PressableScale, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { MotionContext } from '@/components/motion';
import { openProduct, ProductThumb } from '@/components/ScanRow';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { colors, radius, shadow, springs } from '@/theme/theme';
import { isValidBarcode } from '@/lib/openFoodFacts';
import { haptics } from '@/lib/haptics';
import { getScanQuota, uniqueByProduct, useScans, VERDICT_LABEL, VERDICT_TONE, type Quota } from '@/lib/scans';

const FRAME = 268;
/** Temps laissé au cadre pour se refermer sur le code avant d'ouvrir la fiche. */
const LOCK_MS = 320;

export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [quota, setQuota] = useState<Quota | null>(null);
  const history = uniqueByProduct(useScans()).slice(0, 8);
  const { height } = useWindowDimensions();
  const locked = useRef(false);
  const [found, setFound] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // À chaque retour sur l'onglet : on déverrouille le scanner et on recharge le quota.
  useFocusEffect(
    useCallback(() => {
      locked.current = false;
      let alive = true;
      getScanQuota().then((q) => alive && setQuota(q));
      return () => {
        alive = false;
        setTorch(false);
        setFound(false);
        if (timer.current) clearTimeout(timer.current);
      };
    }, []),
  );

  const outOfScans = quota?.scansLeft === 0;

  function open(ean: string) {
    if (locked.current) return;
    locked.current = true;
    router.push({ pathname: '/produit/[ean]', params: { ean, nouveau: '1' } });
  }

  function onScanned({ data }: BarcodeScanningResult) {
    if (locked.current || manual || outOfScans || !isValidBarcode(data)) return;
    locked.current = true;
    haptics.success();
    setFound(true);
    timer.current = setTimeout(() => {
      locked.current = false;
      open(data);
    }, LOCK_MS);
  }

  function submitCode() {
    const ean = code.replace(/\D/g, '');
    if (!isValidBarcode(ean)) {
      haptics.warning();
      return setCodeError('Ce code ne semble pas valide. Il fait 8 ou 13 chiffres, sous le code-barres.');
    }
    setCodeError(null);
    setCode('');
    setManual(false);
    open(ean);
  }

  const granted = permission?.granted;
  // Après un refus définitif, iOS n'affiche plus la demande : seul le passage par les réglages marche.
  const blocked = !!permission && !permission.granted && !permission.canAskAgain;
  const roomy = height > 760;

  return (
    <MotionContext.Provider value={focused}>
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={-TAB_BAR_HEIGHT} style={{ flex: 1, backgroundColor: colors.camera }}>
      {focused ? <StatusBar style="light" /> : null}
      {granted && focused && !outOfScans ? (
        <CameraView
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={onScanned}
        />
      ) : null}

      {granted ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.shade }} /> : null}

      {/* Haut : fermer, quota, lampe */}
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon={X} label="Fermer le scanner" bg={colors.glass} color={colors.white} onPress={() => router.navigate('/')} />
        <View style={{ backgroundColor: colors.glass, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 }}>
          <AppText variant="label" style={{ color: colors.white, fontSize: 13 }}>
            {quota?.premium ? 'Scans illimités' : quota?.scansLeft === 1 ? '1 scan gratuit restant' : `${quota?.scansLeft ?? '…'} scans gratuits restants`}
          </AppText>
        </View>
        <IconButton icon={torch ? FlashlightOff : Flashlight} label={torch ? 'Éteindre la lampe' : 'Allumer la lampe'} disabled={!granted || outOfScans}
          bg={torch ? colors.laser : colors.glass} color={torch ? colors.ink : colors.white} onPress={() => setTorch((t) => !t)} />
      </View>

      {/* Centre : cadre de visée, ou demande d'autorisation, ou quota atteint */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 18 }}>
        {manual ? null : outOfScans ? (
          <Card style={{ alignItems: 'center', gap: 10, width: '100%' }}>
            <Brocco mood="wow" size={90} label="" />
            <AppText variant="h2" style={{ textAlign: 'center' }}>Tu as utilisé tes 10 scans du jour</AppText>
            <AppText variant="caption" style={{ textAlign: 'center' }}>Reviens demain, ou passe Premium pour scanner sans limite.</AppText>
          </Card>
        ) : !permission ? null : !granted ? (
          <Card style={{ alignItems: 'center', gap: 12, width: '100%' }}>
            <Brocco mood="wave" size={90} label="" />
            <AppText variant="h2" style={{ textAlign: 'center' }}>On a besoin de l’appareil photo</AppText>
            <AppText variant="caption" style={{ textAlign: 'center' }}>{blocked ? 'L’accès a été refusé. Active « Appareil photo » dans les réglages du téléphone.' : 'Uniquement pour lire les codes-barres. Aucune photo n’est enregistrée.'}</AppText>
            <Button label={blocked ? 'Ouvrir les réglages' : 'Autoriser la caméra'} icon={Camera} onPress={blocked ? () => Linking.openSettings() : requestPermission} style={{ alignSelf: 'stretch' }} />
          </Card>
        ) : (
          <>
            <View style={{ alignItems: 'center', gap: 4 }}>
              <AppText variant="h2" style={{ color: colors.white, fontSize: 25, lineHeight: 32 }}>{found ? 'Code trouvé\u00A0!' : 'Scanne un produit'}</AppText>
              <AppText variant="caption" style={{ color: colors.white, opacity: 0.85, fontSize: 14 }}>Vise le code-barres, on s’occupe du reste</AppText>
            </View>
            <ViewFinder found={found} />
            {roomy ? (
              <Animated.View entering={FadeInDown.delay(500).springify().damping(16)} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
                <Brocco mood={found ? 'joy' : 'wave'} size={58} label="" playful />
                <View style={{ flexShrink: 1, backgroundColor: colors.white, borderRadius: 18, borderBottomLeftRadius: 5, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 18 }}>
                  <AppText variant="label" style={{ fontSize: 13, lineHeight: 18 }}>Code abîmé{'\u00A0'}? Touche «{'\u00A0'}Saisir un code{'\u00A0'}».</AppText>
                </View>
              </Animated.View>
            ) : null}
          </>
        )}
      </View>

      {/* Bas : derniers scans + saisie manuelle */}
      <View style={{ backgroundColor: colors.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
        paddingTop: 18, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 12, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }}>
          <AppText variant="h2" style={{ fontSize: 18 }}>{manual ? 'Code-barres' : 'Derniers scans'}</AppText>
          <PressableScale onPress={() => { setManual((m) => !m); setCodeError(null); }} hitSlop={6}
            style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 8 }, shadow]}>
            {manual ? <X size={16} color={colors.ink} /> : <Keyboard size={16} color={colors.ink} />}
            <AppText variant="label" style={{ fontSize: 13 }}>{manual ? 'Fermer' : 'Saisir un code'}</AppText>
          </PressableScale>
        </View>

        {manual ? (
          <Animated.View entering={FadeIn.duration(200)} style={{ paddingHorizontal: 20, gap: 10 }}>
            <TextField value={code} onChangeText={setCode} placeholder="3017620422003" keyboardType="number-pad" autoFocus
              returnKeyType="search" onSubmitEditing={submitCode} maxLength={14} />
            {codeError ? <AppText variant="caption" style={{ color: colors.roseInk }}>{codeError}</AppText> : null}
            <Button label="Vérifier ce produit" icon={Search} onPress={submitCode} disabled={outOfScans} />
          </Animated.View>
        ) : history.length === 0 ? (
          <AppText variant="caption" style={{ paddingHorizontal: 20 }}>Tes produits scannés apparaîtront ici.</AppText>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 10, paddingVertical: 4, paddingBottom: 14 }}>
            {history.map((s) => (
              <PressableScale key={s.id} onPress={() => openProduct(s.ean)}>
                <Card style={{ width: 214, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 24 }}>
                  <ProductThumb ean={s.ean} verdict={s.verdict} size={46} />
                  <View style={{ flex: 1, gap: 5 }}>
                    <AppText variant="label" numberOfLines={1}>{s.product_name ?? s.ean}</AppText>
                    <Chip label={VERDICT_LABEL[s.verdict]} tone={VERDICT_TONE[s.verdict]} />
                  </View>
                </Card>
              </PressableScale>
            ))}
          </ScrollView>
        )}
      </View>
    </KeyboardAvoidingView>
    </MotionContext.Provider>
  );
}

/** Cadre de visée : le laser balaie, puis le cadre se resserre et verdit quand un code est lu. */
function ViewFinder({ found }: { found: boolean }) {
  const reduced = useReducedMotion();
  const sweep = useSharedValue(0);
  const lock = useSharedValue(0);
  const h = FRAME * 0.68;

  useEffect(() => {
    if (reduced) return;
    const beam = { duration: 1500, easing: Easing.inOut(Easing.quad) };
    sweep.set(withRepeat(withSequence(withTiming(1, beam), withTiming(-1, beam)), -1));
  }, [reduced, sweep]);
  useEffect(() => {
    lock.set(found ? withSpring(1, springs.pop) : withTiming(0, { duration: 150 }));
  }, [found, lock]);

  const frame = useAnimatedStyle(() => ({ transform: [{ scale: 1 - lock.get() * 0.09 }] }));
  const color = useAnimatedStyle(() => ({ borderColor: interpolateColor(lock.get(), [0, 1], [colors.white, colors.laser]) }));
  const laser = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, lock.get()), transform: [{ translateY: sweep.get() * (h / 2 - 26) }] }));
  const corner = { position: 'absolute' as const, width: 46, height: 46 };

  return (
    <Animated.View style={[{ width: FRAME, height: h, justifyContent: 'center' }, frame]}>
      <Animated.View style={[corner, { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: 24 }, color]} />
      <Animated.View style={[corner, { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: 24 }, color]} />
      <Animated.View style={[corner, { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: 24 }, color]} />
      <Animated.View style={[corner, { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: 24 }, color]} />
      <Animated.View style={[{ height: 3, marginHorizontal: 18, borderRadius: 2, backgroundColor: colors.laser, shadowColor: colors.laser, shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } }, laser]} />
    </Animated.View>
  );
}
