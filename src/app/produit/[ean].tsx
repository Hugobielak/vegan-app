import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Info, RefreshCw, ScanBarcode, TriangleAlert } from 'lucide-react-native';
import { AppText, Button, Card, Chip, IconButton } from '@/components/ui';
import { Brocco, type BroccoMood } from '@/components/Brocco';
import { colors, radius, tones, type Tone } from '@/theme/theme';
import { useAuth } from '@/lib/auth';
import { analyzeVegan, fetchProduct, productName, type IngredientStatus, type OffProduct, type VeganAnalysis } from '@/lib/openFoodFacts';
import { recordScan, VERDICT_TONE } from '@/lib/scans';
import type { ScanVerdict } from '@/lib/database.types';

type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'missing' }
  | { kind: 'ok'; product: OffProduct; analysis: VeganAnalysis };

const TITLE: Record<ScanVerdict, string> = {
  vegan: '100 % vegan\u00A0!',
  vegetarien: 'Végétarien, pas vegan',
  non_vegan: 'Pas vegan',
  inconnu: 'À vérifier',
};
const MOOD: Record<ScanVerdict, BroccoMood> = { vegan: 'joy', vegetarien: 'wow', non_vegan: 'wow', inconnu: 'happy' };
const INGREDIENT_TONE: Record<IngredientStatus, Tone> = { ok: 'surface', doute: 'lav', vegetarien: 'butter', non: 'rose' };

function subtitle(a: VeganAnalysis) {
  const n = a.ingredients.length;
  if (a.verdict === 'vegan') return a.certified ? 'Porte un label vegan' : `Vérifié sur ${n} ingrédient${n > 1 ? 's' : ''}`;
  if (a.verdict === 'inconnu') return a.uncertain ? 'Pas assez d’infos sur ce produit' : 'Certains ingrédients peuvent être d’origine animale';
  return `${a.culprits.length || 1} ingrédient${a.culprits.length > 1 ? 's' : ''} d’origine animale`;
}

export default function Produit() {
  const { ean, nouveau } = useLocalSearchParams<{ ean: string; nouveau?: string }>();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const recorded = useRef(false);
  const userId = session?.user.id;

  useEffect(() => {
    const ctrl = new AbortController();
    fetchProduct(ean, ctrl.signal)
      .then((product) => {
        if (!product) return setState({ kind: 'missing' });
        const analysis = analyzeVegan(product);
        setState({ kind: 'ok', product, analysis });
        if (nouveau === '1' && userId && !recorded.current) {
          recorded.current = true;
          recordScan(userId, ean, productName(product), analysis.verdict);
        }
      })
      .catch(() => !ctrl.signal.aborted && setState({ kind: 'error' }));
    return () => ctrl.abort();
  }, [ean, nouveau, userId, attempt]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/scan'));
  const tone: Tone = state.kind === 'ok' ? VERDICT_TONE[state.analysis.verdict] : 'surface';

  if (state.kind !== 'ok') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 12, paddingHorizontal: 20 }}>
        <IconButton icon={ChevronLeft} label="Retour" onPress={back} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 60 }}>
          <Brocco mood={state.kind === 'loading' ? 'happy' : 'wow'} size={120} label="" />
          <AppText variant="h2" style={{ textAlign: 'center' }}>
            {state.kind === 'loading' ? 'On vérifie les ingrédients…' : state.kind === 'missing' ? 'Produit introuvable' : 'Pas de connexion'}
          </AppText>
          <AppText variant="caption" style={{ textAlign: 'center' }}>
            {state.kind === 'loading'
              ? `Code ${ean}`
              : state.kind === 'missing'
                ? 'Ce produit n’est pas encore dans Open Food Facts. Regarde la liste des ingrédients sur l’emballage.'
                : 'Vérifie ta connexion Internet, puis réessaie.'}
          </AppText>
          {state.kind === 'error' ? (
            <Button label="Réessayer" icon={RefreshCw} onPress={() => { setState({ kind: 'loading' }); setAttempt((a) => a + 1); }} />
          ) : null}
          {state.kind === 'missing' ? <Button label="Scanner un autre produit" icon={ScanBarcode} onPress={back} /> : null}
        </View>
      </View>
    );
  }

  const { product, analysis } = state;
  const meta = [product.brands?.split(',')[0]?.trim(), product.quantity].filter(Boolean).join(' · ');
  const image = product.image_front_small_url || product.image_front_url;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 32, gap: 14 }}>
      <View style={{ backgroundColor: tones[tone].bg, paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 56,
        borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, alignItems: 'center', gap: 4 }}>
        <View style={{ alignSelf: 'stretch' }}>
          <IconButton icon={ChevronLeft} label="Retour" onPress={back} />
        </View>
        <Brocco mood={MOOD[analysis.verdict]} size={130} label="" />
        <AppText variant="title" style={{ color: tones[tone].fg, fontSize: 30, textAlign: 'center' }}>{TITLE[analysis.verdict]}</AppText>
        <AppText variant="label" style={{ color: tones[tone].fg, opacity: 0.85 }}>{subtitle(analysis)}</AppText>
      </View>

      <View style={{ paddingHorizontal: 20, gap: 14, marginTop: -40 }}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 64, height: 64, borderRadius: radius.sm, backgroundColor: colors.butter, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            {image ? <Image source={image} style={{ width: 64, height: 64 }} contentFit="cover" /> : <ScanBarcode size={26} color={colors.butterInk} />}
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <AppText variant="label" style={{ fontSize: 17 }} numberOfLines={2}>{productName(product)}</AppText>
            {meta ? <AppText variant="caption">{meta}</AppText> : null}
          </View>
        </Card>

        {analysis.culprits.length > 0 ? (
          <Card tone="rose" style={{ flexDirection: 'row', gap: 10 }}>
            <TriangleAlert size={20} color={colors.roseInk} />
            <AppText variant="label" style={{ flex: 1, color: colors.roseInk }}>
              Contient : {analysis.culprits.map((c) => c.name.toLowerCase()).join(', ')}.
            </AppText>
          </Card>
        ) : null}

        {analysis.doubts.length > 0 ? (
          <Card tone="lav" style={{ flexDirection: 'row', gap: 10 }}>
            <Info size={20} color={colors.lavInk} />
            <AppText variant="caption" style={{ flex: 1, color: colors.lavInk, fontSize: 13.5 }}>
              Bon à savoir : {analysis.doubts.map((c) => c.name.toLowerCase()).join(', ')} {analysis.doubts.length > 1 ? 'peuvent' : 'peut'} être d’origine animale ou végétale. Le fabricant peut te le confirmer.
            </AppText>
          </Card>
        ) : null}

        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <AppText variant="h2" style={{ fontSize: 18 }}>Ingrédients</AppText>
            <AppText variant="caption" style={{ fontSize: 11.5 }}>Source : Open Food Facts</AppText>
          </View>
          {analysis.ingredients.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {analysis.ingredients.map((i, k) => (
                <View key={`${i.name}-${k}`} style={i.status === 'ok' ? { borderWidth: 1, borderColor: colors.line, borderRadius: radius.pill } : undefined}>
                  <Chip label={i.name} tone={INGREDIENT_TONE[i.status]} />
                </View>
              ))}
            </View>
          ) : (
            <AppText variant="caption">
              {product.ingredients_text_fr || product.ingredients_text || 'Liste des ingrédients non renseignée.'}
            </AppText>
          )}
        </Card>

        <Button label="Scanner un autre produit" icon={ScanBarcode} onPress={back} />
        <AppText variant="caption" style={{ textAlign: 'center', fontSize: 11 }}>
          Données Open Food Facts (licence ODbL). Vérifie toujours l’emballage en cas d’allergie.
        </AppText>
      </View>
    </ScrollView>
  );
}
