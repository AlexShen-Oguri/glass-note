import React, {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';

import {LOCALES, type Locale} from '../../domain/contracts';
import {t} from '../../i18n/ui';
import {useApp} from '../../platform/AppProvider';
import {colors, editorialLayout, editorialType, radii, typography} from '../../theme/tokens';
import {useReduceMotion, useViewport} from '../discovery/components';
import {motionData} from '../motion/attributes';
import {MotionModal} from '../motion/primitives';
import {NavigationIcon} from './NavigationIcon';

const languageNames: Record<Locale, string> = {
  en: 'English', zh: '中文', fr: 'Français', de: 'Deutsch', es: 'Español', ko: '한국어', ja: '日本語', it: 'Italiano',
};

export function NavigationPreferences({languageOnly = false}: {languageOnly?: boolean} = {}) {
  const {locale, setLocale, unit, setUnit, motionPaused, setMotionPaused} = useApp();
  const [languageOpen, setLanguageOpen] = useState(false);
  const reduceMotion = useReduceMotion();
  const {height} = useViewport();
  return (
    <>
      <View style={styles.tools}>
        <Pressable accessibilityRole="button" accessibilityLabel={t(locale, 'language')}
          onPress={() => setLanguageOpen(true)} style={({pressed}) => [styles.tool, languageOnly && styles.languageButton, pressed && styles.pressed]}>
          <Text style={styles.toolText}>{languageOnly || locale === 'zh' ? languageNames[locale] : locale.toUpperCase()}</Text>
        </Pressable>
        {!languageOnly && <><Pressable accessibilityRole="button" accessibilityLabel={t(locale, 'units')}
          onPress={() => setUnit(unit === 'ml' ? 'oz' : 'ml')} style={({pressed}) => [styles.tool, pressed && styles.pressed]}>
          <Text style={styles.toolText}>{unit === 'ml' ? 'ml' : 'fl oz'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={t(locale, motionPaused ? 'resume' : 'pause')}
          onPress={() => setMotionPaused(!motionPaused)} style={({pressed}) => [styles.tool, pressed && styles.pressed]}>
          <NavigationIcon name={motionPaused ? 'play' : 'pause'} />
        </Pressable></>}
      </View>
      <MotionModal transparent visible={languageOpen} animationType={motionPaused || reduceMotion ? 'none' : 'fade'} onRequestClose={() => setLanguageOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setLanguageOpen(false)}>
          <Pressable {...motionData({motionSurface: ''})} style={styles.panel} onPress={event => event.stopPropagation()}>
            <View style={styles.headingRow}>
              <Text style={styles.heading}>{t(locale, 'language')}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t(locale, 'close')} onPress={() => setLanguageOpen(false)} style={styles.tool}>
                <Text style={styles.close}>×</Text>
              </Pressable>
            </View>
            <ScrollView style={{maxHeight: Math.min(height * 0.65, 480)}} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
              {LOCALES.map(choice => (
                <Pressable key={choice} accessibilityRole="button" accessibilityState={{selected: choice === locale}}
                  onPress={() => {setLocale(choice); setLanguageOpen(false);}}
                  style={[styles.choice, choice === locale && styles.activeChoice]}>
                  <Text style={[styles.code, choice === locale && styles.activeText]}>{choice.toUpperCase()}</Text>
                  <Text style={[styles.name, choice === locale && styles.activeText]}>{languageNames[choice]}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </MotionModal>
    </>
  );
}

const styles = StyleSheet.create({
  tools: {flexDirection: 'row', alignItems: 'center', backgroundColor: colors.panel, borderRadius: radii.pill},
  tool: {width: editorialLayout.touchTarget, minHeight: editorialLayout.touchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill},
  toolText: {fontFamily: typography.label, color: colors.secondary, fontSize: editorialType.control, lineHeight: 18, textAlign: 'center'},
  languageButton: {width: 'auto', minWidth: 92, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.controlBorder},
  pressed: {backgroundColor: colors.accentSoft},
  backdrop: {flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', alignItems: 'center', padding: 22},
  panel: {width: '100%', maxWidth: 480, backgroundColor: colors.panel, borderRadius: radii.small, padding: 22},
  headingRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14},
  heading: {color: colors.text, fontFamily: typography.display, fontSize: 34, fontWeight: '400'},
  close: {color: colors.secondary, fontSize: 28},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  choice: {width: '48%', minHeight: 68, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.controlBorder, padding: 12, justifyContent: 'center'},
  activeChoice: {backgroundColor: colors.accent, borderColor: colors.accent},
  code: {fontFamily: typography.label, fontSize: editorialType.control, color: colors.muted, fontWeight: '700', letterSpacing: 1},
  name: {fontFamily: typography.body, color: colors.text, fontSize: editorialType.control, marginTop: 4},
  activeText: {color: colors.onAccent},
});
