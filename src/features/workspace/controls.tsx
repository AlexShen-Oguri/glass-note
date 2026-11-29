import React from 'react';
import {Link, type Href} from 'expo-router';
import {Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle} from 'react-native';
import {colors, editorialLayout, editorialPill, editorialType, radii, typography} from '../../theme/tokens';

export interface ButtonProps {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  primary?: boolean;
  selected?: boolean;
  quiet?: boolean;
  disabled?: boolean;
  danger?: boolean;
  pill?: boolean;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export function Button({label, accessibilityLabel = label, onPress, primary, selected, quiet, disabled, danger, pill, style, labelStyle}: ButtonProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{disabled, selected}}
      disabled={disabled} onPress={onPress}
      style={({pressed}) => [pill ? editorialPill.button : styles.button, quiet && styles.quiet, selected && styles.selected, primary && styles.primary,
        danger && styles.danger, style, disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={[pill ? editorialPill.label : styles.buttonLabel, danger && styles.dangerLabel, primary && styles.primaryLabel, labelStyle]}>{label}</Text>
    </Pressable>
  );
}

export function RoundPrimaryButton({label, onPress, href, compact, diameter, disabled, testID}: {
  label: string;
  onPress?: () => void;
  href?: Href;
  compact?: boolean;
  diameter?: number;
  disabled?: boolean;
  testID?: string;
}) {
  const button = (
    <Pressable accessibilityRole={href && !disabled ? 'link' : 'button'} accessibilityLabel={label} accessibilityState={{disabled}}
      disabled={disabled} onPress={onPress} testID={testID}
      style={StyleSheet.flatten<ViewStyle>([styles.button, styles.primary, styles.round, compact && styles.roundCompact,
        diameter === undefined ? undefined : [styles.roundSmall, {width: diameter, height: diameter}], disabled && styles.disabled])}>
      <Text style={[styles.buttonLabel, styles.primaryLabel, styles.roundLabel, diameter !== undefined && styles.roundSmallLabel]}>{label}</Text>
      <Text aria-hidden style={styles.roundArrow}>→</Text>
    </Pressable>
  );
  return href && !disabled ? <Link href={href} asChild>{button}</Link> : button;
}

export function Chip({label, selected, onPress, disabled, role = 'button'}: Pick<ButtonProps, 'label' | 'onPress' | 'disabled'> & {
  selected: boolean;
  role?: 'button' | 'checkbox';
}) {
  const checkbox = role === 'checkbox';
  return (
    <Pressable accessibilityRole={role} accessibilityState={checkbox ? {checked: selected, disabled} : {selected, disabled}}
      aria-checked={checkbox ? selected : undefined} aria-pressed={checkbox ? undefined : selected} disabled={disabled} onPress={onPress}
      {...(checkbox && Platform.OS === 'web' ? {onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
        // React Native Web handles Enter for this role. Space needs its own activation.
        if (event.key !== ' ') return;
        event.preventDefault();
        if (!disabled && !event.repeat) onPress();
      }} : {})}
      style={({pressed}) => [styles.button, styles.chip, selected && styles.primary, disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={[styles.chipLabel, selected && styles.primaryLabel]}>{label}</Text>
    </Pressable>
  );
}

export function PageTabs<Key extends string>({items, selected, onSelect, mode = 'tabs', style}: {
  items: readonly {key: Key; label: string}[];
  selected: Key;
  onSelect: (key: Key) => void;
  mode?: 'tabs' | 'buttons';
  style?: StyleProp<ViewStyle>;
}) {
  const tabs = mode === 'tabs';
  return (
    <View accessibilityRole={tabs ? 'tablist' : undefined} style={[styles.tabs, style]}>
      {items.map(({key, label}) => (
        <Pressable key={key} accessibilityRole={tabs ? 'tab' : 'button'}
          accessibilityState={tabs ? {selected: key === selected} : undefined} aria-pressed={tabs ? undefined : key === selected}
          onPress={() => onSelect(key)} style={({pressed}) => [styles.tab, selected === key && styles.activeTab, pressed && styles.pressed]}>
          <Text style={[styles.tabLabel, selected === key && styles.activeTabLabel]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: editorialLayout.touchTarget, minWidth: editorialLayout.touchTarget, paddingHorizontal: 16, paddingVertical: 10, borderRadius: radii.pill,
    borderWidth: 1, borderColor: colors.controlBorder, justifyContent: 'center', alignItems: 'center', flexShrink: 1,
  },
  buttonLabel: {fontFamily: typography.body, color: colors.accent, fontSize: editorialType.control, lineHeight: 20, textAlign: 'center'},
  quiet: {borderColor: 'transparent', paddingHorizontal: 10},
  selected: {borderColor: colors.accent, backgroundColor: colors.accentSoft},
  primary: {borderColor: colors.accent, backgroundColor: colors.accent},
  primaryLabel: {color: colors.onAccent},
  danger: {borderColor: colors.danger},
  dangerLabel: {color: colors.danger},
  disabled: {opacity: 0.45},
  pressed: {opacity: 0.78},
  round: {width: 148, height: 148, borderRadius: radii.pill, gap: 5},
  roundCompact: {width: 112, height: 112, paddingHorizontal: 13},
  roundSmall: {paddingHorizontal: 6, paddingVertical: 5, gap: 2},
  roundLabel: {fontSize: 16, lineHeight: 22},
  roundSmallLabel: {fontSize: editorialType.compactControl, lineHeight: 18},
  roundArrow: {color: colors.onAccent, fontSize: 22, lineHeight: 25},
  chip: {maxWidth: '100%', paddingHorizontal: 14},
  chipLabel: {color: colors.secondary, fontFamily: typography.body, fontSize: editorialType.control, lineHeight: 20, textAlign: 'center'},
  tabs: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, borderBottomWidth: 1, borderColor: colors.border},
  tab: {minHeight: editorialLayout.touchTarget, minWidth: editorialLayout.touchTarget, paddingHorizontal: 4, paddingVertical: 8, justifyContent: 'center',
    borderBottomWidth: 2, borderBottomColor: 'transparent', flexShrink: 1},
  activeTab: {borderBottomColor: colors.accent},
  tabLabel: {color: colors.secondary, fontFamily: typography.body, fontSize: editorialType.navigation, lineHeight: 24, textAlign: 'center'},
  activeTabLabel: {color: colors.accent},
});
