import {MotionFloat} from '../motion/primitives';
import React, {useSyncExternalStore} from 'react';
import {
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import {type Locale, type MediaAsset} from '../../domain/contracts';
import type {UiKey} from '../../i18n/keys';
import {t} from '../../i18n/ui';
import {colors, editorialType, radii, typography} from '../../theme/tokens';
import {useSystemMotionPreference} from '../motion/systemPreference';
import {motionData} from '../motion/attributes';
import {drinkImageFit, drinkImagePosition} from '../../media/drink-framing';

export const serif = typography.display;
export const discoverySearchId = 'catalogue-search';

export function focusDiscoverySearch() {
  const input = document.getElementById(discoverySearchId);
  if (input instanceof HTMLInputElement) input.focus();
}
export function isAiMedia(asset?: MediaAsset) {
  return asset?.origin === 'ai-generated' || asset?.origin === 'ai-styled';
}

const subscribeToClient = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
const serverViewport = {width: 390, height: 844};

export function useViewport() {
  const live = useWindowDimensions();
  // Preserve the static export during hydration, but use real dimensions on every client navigation.
  const client = useSyncExternalStore(subscribeToClient, clientSnapshot, serverSnapshot);
  return client ? live : serverViewport;
}

export function isCompactViewport({width, height}: {width: number; height: number}) {
  return width <= 700 || (width <= 900 && height <= 500);
}

export function useReduceMotion() {
  return useSystemMotionPreference().reduced;
}

export function PhotoFrame({
  asset,
  locale,
  ratio = 4 / 3,
  thumbnail = false,
  fill = false,
  decorative = false,
  borderRadius = radii.small,
  showIllustrationLabel = false,
}: {
  asset?: MediaAsset;
  locale: Locale;
  ratio?: number;
  thumbnail?: boolean;
  fill?: boolean;
  decorative?: boolean;
  borderRadius?: number;
  showIllustrationLabel?: boolean;
}) {
  const imageAccessibilityLabel = isAiMedia(asset)
    ? t(locale, 'aiImage' as UiKey)
    : t(locale, asset?.kind === 'drink-illustration' ? 'photoIllustration' : 'photograph');
  return (
    <View {...motionData({drinkFrame: ''})} style={[styles.photoFrame, {aspectRatio: ratio, borderRadius}, fill && styles.fillPhotoFrame]}>
      {asset ? (
        <img src={thumbnail ? asset.thumbnailUri ?? asset.uri : asset.uri} alt={decorative ? '' : imageAccessibilityLabel}
          draggable={false} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectPosition:drinkImagePosition,
            objectFit:drinkImageFit(asset, ratio)}} />
      ) : !decorative ? (
        <View style={styles.photoPending}>
          <View style={styles.photoRule} />
          <Text style={styles.photoPendingEyebrow}>GLASS NOTES</Text>
          <Text style={styles.photoPendingText}>{t(locale, 'photoPending')}</Text>
        </View>
      ) : null}
      {showIllustrationLabel && !isAiMedia(asset) && asset?.kind === 'drink-illustration' ? (
        <View style={styles.illustrationLabel}><Text style={styles.illustrationText}>{t(locale, 'photoIllustration')}</Text></View>
      ) : null}
    </View>
  );
}

export function FloatingColumn({
  children,
  index,
  paused,
  reduceMotion,
}: {
  children: React.ReactNode;
  index: number;
  paused: boolean;
  reduceMotion: boolean;
}) {
  return <MotionFloat {...{index, paused, reduceMotion}} style={styles.ambientColumn}>{children}</MotionFloat>;
}

export {Chip as SelectionChip} from '../workspace/controls';

const styles = StyleSheet.create({
  photoFrame: {overflow: 'hidden', width: '100%', position:'relative', backgroundColor: colors.raised},
  fillPhotoFrame: {flexGrow:1},
  photoPending: {flex: 1, padding: 22, justifyContent: 'flex-end'},
  photoRule: {height: 1, width: 38, backgroundColor: colors.accent, marginBottom: 12},
  photoPendingEyebrow: {color: colors.muted, fontSize: editorialType.control, letterSpacing: 1.1, fontWeight: '800'},
  photoPendingText: {color: colors.text, fontFamily: serif, fontSize: 17, marginTop: 4},
  illustrationLabel: {position: 'absolute', left: 10, right: 10, bottom: 10, backgroundColor: colors.panel, paddingHorizontal: 9, paddingVertical: 6, borderRadius: radii.small},
  illustrationText: {color: colors.secondary, fontSize: editorialType.control, lineHeight: 20},
  ambientColumn: {flex: 1, gap: 24},
});
