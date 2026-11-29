import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {Locale} from '../../domain/contracts';
import {favoriteCopy} from '../../i18n/favorites';
import {favoriteListText} from '../../i18n/favorite-lists';
import {recipeActionsText} from '../../i18n/recipe-actions';
import {useFavorites} from '../../platform/FavoritesProvider';
import {colors, editorialPill, editorialTextAction, radii} from '../../theme/tokens';
import {MotionFavorite} from '../motion/Favorite';

export function FavoriteButton({versionId, locale, compact = false, pill = false, text = false}: {versionId: string; locale: Locale; compact?: boolean; pill?: boolean; text?: boolean}) {
  const {versionIds, toggle, storageAvailable, saving, error, retry} = useFavorites();
  const saved = versionIds.includes(versionId);
  const [pendingIntent, setPendingIntent] = useState<{versionId: string; saved: boolean} | null>(null);
  const currentIntent = pendingIntent?.versionId === versionId ? pendingIntent : null;
  useEffect(() => {
    if (pendingIntent && pendingIntent.versionId !== versionId) setPendingIntent(null);
  }, [pendingIntent, versionId]);
  useEffect(() => {
    if (!saving && !error && currentIntent && saved === currentIntent.saved) setPendingIntent(null);
  }, [currentIntent, error, saved, saving]);
  const confirmedSaved = saved && storageAvailable && !error && (!saving || !currentIntent) && currentIntent?.saved !== false;
  const retryable = error === 'write' && !saving;
  const copy = favoriteCopy(locale);
  const pending = saving && Boolean(currentIntent);
  const label = confirmedSaved ? copy.saved : retryable ? favoriteListText(locale, 'retry') : pending ? favoriteListText(locale, 'saving') : copy.save;
  const visibleLabel = retryable ? recipeActionsText(locale, 'favoriteRetry') : pending ? recipeActionsText(locale, 'favoritePending')
    : `${confirmedSaved ? '♥' : '♡'} ${recipeActionsText(locale, confirmedSaved ? 'favorited' : 'favorite')}`;
  return <View style={text&&styles.textActionWrap}>
    <MotionFavorite key={versionId} selected={confirmedSaved}>
    <Pressable accessibilityRole="button" accessibilityLabel={label === copy.saved ? copy.remove : label} accessibilityHint={retryable ? favoriteListText(locale, 'saveFailed') : undefined}
      accessibilityState={{selected: saved, busy: saving}} disabled={saving} onPress={() => retryable ? void retry() : (setPendingIntent({versionId, saved: !saved}), toggle(versionId))}
      style={({pressed}) => [styles.button, compact && styles.compact, pill && styles.pill, confirmedSaved && styles.saved,
        text&&editorialTextAction.button, pressed && {opacity: 0.7}, saving && {opacity: 0.7}]}>
      {text ? <Text style={editorialTextAction.label}>{visibleLabel}</Text> : pill ?
        <Text style={[editorialPill.label, confirmedSaved && styles.active]}>{confirmedSaved ? '♥' : '♡'} {label}</Text> : <>
        <Text style={[styles.heart, confirmedSaved && styles.active]}>{confirmedSaved ? '♥' : '♡'}</Text>
        {!compact && <Text style={[styles.label, confirmedSaved && styles.active]}>{label}</Text>}
      </>}
    </Pressable>
    </MotionFavorite>
    {!compact && (!storageAvailable || retryable) && <Text accessibilityRole="alert" style={styles.warning}>{retryable ? favoriteListText(locale, 'saveFailed') : copy.storage}</Text>}
  </View>;
}
const styles = StyleSheet.create({
  button: {minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 18, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.controlBorder, backgroundColor: colors.panel},
  compact: {width: 44, height: 44, minHeight: 44, paddingHorizontal: 0, backgroundColor: colors.panel},
  pill: {...editorialPill.button, minHeight: editorialPill.button.height, backgroundColor: 'transparent'},
  saved: {backgroundColor: colors.accent, borderColor: colors.accent},
  heart: {fontSize: 24, lineHeight: 28, color: colors.accent},
  label: {fontSize: 15, fontWeight: '700', color: colors.text},
  active: {color: colors.onAccent},
  warning: {color: colors.accent, fontSize: 13, lineHeight: 19, marginTop: 8},
  textActionWrap: {minWidth:0},
});
