import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Linking, ScrollView, useWindowDimensions, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { Easing, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Flashlight, FlashlightOff, Keyboard, X } from 'lucide-react-native';
import { AppText, Button, IconButton, PressableScale, Sheet, TextField } from '@/components/ui';
import { Image } from 'expo-image';
import { Brocco, type BroccoMood } from '@/components/Brocco';
import { MotionContext } from '@/components/motion';
import { Seal } from '@/components/Object3D';
import { productLabel } from '@/lib/label';
import { openProduct } from '@/lib/openProduct';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { colors, radius, springs } from '@/theme/theme';
import type { Scan } from '@/lib/database.types';
import { cachedProduct, isValidBarcode } from '@/lib/openFoodFacts';
import { haptics } from '@/lib/haptics';
import { useAuth } from '@/lib/auth';
import { quotaOf, uniqueByProduct, useScans, useScanSync, VERDICT_LABEL } from '@/lib/scans';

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
  const { profile } = useAuth();
  const scans = useScans();
  useScanSync();
  const quota = quotaOf(scans, profile.premium);
  const history = uniqueByProduct(scans).slice(0, 8);
  const { height } = useWindowDimensions();
  const locked = useRef(false);
  const [found, setFound] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // À chaque retour sur l'onglet : on déverrouille le scanner.
  useFocusEffect(
    useCallback(() => {
      locked.current = false;
      return () => {
        setTorch(false);
        setFound(false);
        if (timer.current) clearTimeout(timer.current);
      };
    }, []),
  );

  const outOfScans = quota.scansLeft === 0;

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

  function closeManual() {
    setManual(false);
    setCodeError(null);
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
    <View style={{ flex: 1, backgroundColor: colors.camera }}>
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
            {quota.premium ? 'Scans illimités' : quota.scansLeft === 1 ? '1 scan gratuit restant' : `${quota.scansLeft} scans gratuits restants`}
          </AppText>
        </View>
        <IconButton icon={torch ? FlashlightOff : Flashlight} label={torch ? 'Éteindre la lampe' : 'Allumer la lampe'} disabled={!granted || outOfScans}
          bg={torch ? colors.laser : colors.glass} color={torch ? colors.ink : colors.white} onPress={() => setTorch((t) => !t)} />
      </View>

      {/* Centre : cadre de visée, ou demande d'autorisation, ou quota atteint */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 18 }}>
        {outOfScans ? (
          <Notice mood="wow" title="Tes 10 scans du jour sont faits" text="Reviens demain, ou passe Premium pour scanner sans limite." />
        ) : !permission ? null : !granted ? (
          <Notice mood="wave" title="On a besoin de l’appareil photo" text={blocked ? 'L’accès a été refusé. Active « Appareil photo » dans les réglages du téléphone.' : 'Uniquement pour lire les codes-barres. Aucune photo n’est enregistrée.'}>
            <PressableScale onPress={blocked ? () => Linking.openSettings() : requestPermission} style={{ height: 58, borderRadius: 29, paddingHorizontal: 30, marginTop: 14, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
              <AppText variant="label" style={{ fontSize: 16.5, lineHeight: 22 }}>{blocked ? 'Ouvrir les réglages' : 'Autoriser la caméra'}</AppText>
            </PressableScale>
          </Notice>
        ) : (
          <>
            <ViewFinder found={found} />
            <AppText variant="h2" accessibilityLiveRegion="polite" style={{ color: colors.white, marginTop: 12 }}>{found ? 'Code trouvé\u00A0!' : 'Vise le code-barres'}</AppText>
          </>
        )}
      </View>

      {/* Bas : saisie manuelle et derniers produits, posés sur l'image */}
      <View style={{ paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 34, gap: 20 }}>
        <PressableScale onPress={() => setManual(true)} disabled={outOfScans} hitSlop={8} style={{ alignSelf: 'center', height: 46, paddingHorizontal: 20, borderRadius: 23, backgroundColor: colors.glass, flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <Keyboard size={18} color={colors.white} />
          <AppText variant="label" style={{ color: colors.white }}>Saisir un code</AppText>
        </PressableScale>
        {history.length && roomy ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, gap: 16 }}>
            {history.map((s) => <Recent key={s.id} scan={s} />)}
          </ScrollView>
        ) : null}
      </View>

      <Sheet visible={manual} onClose={closeManual} label="Saisir un code-barres">
        <View style={{ gap: 16 }}>
          <View style={{ gap: 4 }}>
            <AppText variant="title" accessibilityRole="header">Saisir un code</AppText>
            <AppText style={{ color: colors.muted }}>Les 8 ou 13 chiffres sous le code-barres.</AppText>
          </View>
          <TextField value={code} onChangeText={(v) => { setCode(v); setCodeError(null); }} placeholder="3017620422003" accessibilityLabel="Code-barres" keyboardType="number-pad" autoFocus
            onSubmitEditing={submitCode} maxLength={14} style={{ height: 68, fontSize: 25, letterSpacing: 1.5 }} />
          {codeError ? <AppText variant="label" accessibilityLiveRegion="polite" style={{ color: colors.roseInk }}>{codeError}</AppText> : null}
          <Button label="Vérifier ce produit" onPress={submitCode} />
        </View>
      </Sheet>
    </View>
    </MotionContext.Provider>
  );
}

/** Quand la caméra ne peut pas tourner : Brocco explique, sur le fond noir, sans carte. */
function Notice({ mood, title, text, children }: { mood: BroccoMood; title: string; text: string; children?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: 10, maxWidth: 330 }}>
      <Brocco mood={mood} size={170} label="" />
      <AppText variant="title" accessibilityRole="header" style={{ textAlign: 'center', color: colors.white, fontSize: 29, lineHeight: 34 }}>{title}</AppText>
      <AppText style={{ textAlign: 'center', color: colors.white, opacity: 0.74 }}>{text}</AppText>
      {children}
    </View>
  );
}

function Recent({ scan }: { scan: Scan }) {
  const p = cachedProduct(scan.ean);
  const image = p?.image_front_small_url || p?.image_front_url;
  const name = productLabel(scan.product_name ?? '') || scan.ean;
  return (
    <PressableScale accessibilityLabel={`${name}, ${VERDICT_LABEL[scan.verdict]}`} onPress={() => openProduct(scan.ean)}>
      <View style={{ width: 66, height: 78, borderRadius: 18, padding: 3, backgroundColor: colors.white }}>
        <View style={{ flex: 1, borderRadius: 15, overflow: 'hidden', backgroundColor: colors.bg, justifyContent: 'center', padding: image ? 0 : 5 }}>
          {image ? <Image source={image} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={200} />
            : <AppText maxFontSizeMultiplier={1} variant="label" numberOfLines={4} style={{ fontSize: 10.5, lineHeight: 13, textAlign: 'center' }}>{name}</AppText>}
        </View>
      </View>
      <View style={{ position: 'absolute', right: -11, top: -11 }}><Seal verdict={scan.verdict} size={34} /></View>
    </PressableScale>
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
