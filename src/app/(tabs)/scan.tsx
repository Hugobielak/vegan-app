import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, Flashlight, FlashlightOff, Keyboard, Search } from 'lucide-react-native';
import { AppText, Button, Card, Chip, TextField } from '@/components/ui';
import { Brocco } from '@/components/Brocco';
import { TAB_BAR_HEIGHT } from '@/components/TabBar';
import { colors, radius, shadow } from '@/theme/theme';
import { isValidBarcode } from '@/lib/openFoodFacts';
import { getScanQuota, recentScans, VERDICT_LABEL, VERDICT_TONE, type Quota } from '@/lib/scans';
import type { Scan } from '@/lib/database.types';

const FRAME = 250;

export default function ScanScreen() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [history, setHistory] = useState<Scan[]>([]);
  const locked = useRef(false);

  // À chaque retour sur l'onglet : on déverrouille le scanner et on recharge quota + historique.
  useFocusEffect(
    useCallback(() => {
      locked.current = false;
      let alive = true;
      Promise.all([getScanQuota(), recentScans(8)]).then(([q, h]) => {
        if (!alive) return;
        setQuota(q);
        setHistory(h);
      });
      return () => {
        alive = false;
        setTorch(false);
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
    if (outOfScans || !isValidBarcode(data)) return;
    open(data);
  }

  function submitCode() {
    const ean = code.replace(/\D/g, '');
    if (!isValidBarcode(ean)) return setCodeError('Ce code ne semble pas valide. Il fait 8 ou 13 chiffres, sous le code-barres.');
    setCodeError(null);
    setCode('');
    setManual(false);
    open(ean);
  }

  const granted = permission?.granted;

  return (
    <View style={{ flex: 1, backgroundColor: colors.camera }}>
      {granted && focused && !outOfScans ? (
        <CameraView
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={onScanned}
        />
      ) : null}

      {/* Haut : quota + lampe */}
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ width: 44 }} />
        <View style={{ backgroundColor: colors.glass, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 }}>
          <AppText variant="label" style={{ color: colors.white, fontSize: 13 }}>
            {quota?.premium ? 'Scans illimités' : `${quota?.scansLeft ?? '…'} scans gratuits restants`}
          </AppText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={torch ? 'Éteindre la lampe' : 'Allumer la lampe'} onPress={() => setTorch((t) => !t)}
          style={{ width: 44, height: 44, borderRadius: 16, backgroundColor: colors.glass, alignItems: 'center', justifyContent: 'center' }}>
          {torch ? <FlashlightOff size={20} color={colors.white} /> : <Flashlight size={20} color={colors.white} />}
        </Pressable>
      </View>

      {/* Centre : cadre de visée, ou demande d'autorisation, ou quota atteint */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 18 }}>
        {outOfScans ? (
          <Card style={{ alignItems: 'center', gap: 10, width: '100%' }}>
            <Brocco mood="wow" size={90} label="" />
            <AppText variant="h2" style={{ textAlign: 'center' }}>Tu as utilisé tes 10 scans du jour</AppText>
            <AppText variant="caption" style={{ textAlign: 'center' }}>Reviens demain, ou passe Premium pour scanner sans limite.</AppText>
          </Card>
        ) : !granted ? (
          <Card style={{ alignItems: 'center', gap: 12, width: '100%' }}>
            <Brocco mood="wave" size={90} label="" />
            <AppText variant="h2" style={{ textAlign: 'center' }}>On a besoin de l’appareil photo</AppText>
            <AppText variant="caption" style={{ textAlign: 'center' }}>Uniquement pour lire les codes-barres. Aucune photo n’est enregistrée.</AppText>
            <Button label="Autoriser la caméra" icon={Camera} onPress={requestPermission} style={{ alignSelf: 'stretch' }} />
          </Card>
        ) : (
          <>
            <View style={{ alignItems: 'center', gap: 4 }}>
              <AppText variant="h2" style={{ color: colors.white, fontSize: 24 }}>Scanne un produit</AppText>
              <AppText variant="caption" style={{ color: colors.white, opacity: 0.8, fontSize: 13.5 }}>Vise le code-barres, on s’occupe du reste</AppText>
            </View>
            <ViewFinder />
          </>
        )}
      </View>

      {/* Bas : derniers scans + saisie manuelle */}
      <View style={{ backgroundColor: colors.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
        paddingTop: 18, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 12, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }}>
          <AppText variant="h2" style={{ fontSize: 18 }}>Derniers scans</AppText>
          <Pressable accessibilityRole="button" onPress={() => setManual((m) => !m)}
            style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 8 }, shadow]}>
            <Keyboard size={16} color={colors.ink} />
            <AppText variant="label" style={{ fontSize: 13 }}>Saisir un code</AppText>
          </Pressable>
        </View>

        {manual ? (
          <View style={{ paddingHorizontal: 20, gap: 10 }}>
            <TextField value={code} onChangeText={setCode} placeholder="3017620422003" keyboardType="number-pad" autoFocus
              returnKeyType="search" onSubmitEditing={submitCode} maxLength={14} />
            {codeError ? <AppText variant="caption" style={{ color: colors.roseInk }}>{codeError}</AppText> : null}
            <Button label="Vérifier ce produit" icon={Search} onPress={submitCode} disabled={outOfScans} />
          </View>
        ) : history.length === 0 ? (
          <AppText variant="caption" style={{ paddingHorizontal: 20 }}>Tes produits scannés apparaîtront ici.</AppText>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 10, paddingBottom: 6 }}>
            {history.map((s) => (
              <Pressable key={s.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/produit/[ean]', params: { ean: s.ean } })}>
                <Card style={{ width: 168, gap: 8, padding: 14 }}>
                  <AppText variant="label" numberOfLines={1}>{s.product_name ?? s.ean}</AppText>
                  <Chip label={VERDICT_LABEL[s.verdict]} tone={VERDICT_TONE[s.verdict]} />
                </Card>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

function ViewFinder() {
  const corner = { position: 'absolute' as const, width: 46, height: 46, borderColor: colors.white };
  return (
    <View style={{ width: FRAME, height: FRAME * 0.72, justifyContent: 'center' }}>
      <View style={[corner, { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: 22 }]} />
      <View style={[corner, { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: 22 }]} />
      <View style={[corner, { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: 22 }]} />
      <View style={[corner, { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: 22 }]} />
      <View style={{ height: 3, marginHorizontal: 18, borderRadius: 2, backgroundColor: colors.laser, shadowColor: colors.laser, shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }} />
    </View>
  );
}
