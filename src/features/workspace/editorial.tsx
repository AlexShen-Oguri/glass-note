import React, {type PropsWithChildren, type ReactNode} from 'react';
import {StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle} from 'react-native';
import {colors, editorialType, typography} from '../../theme/tokens';

export function Statistic({value, label, style, valueStyle}: {
  value: number | string;
  label?: string;
  style?: StyleProp<ViewStyle>;
  valueStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View style={[styles.statistic, style]}>
      <Text style={[styles.value, valueStyle]}>{value}</Text>
      {label && <Text testID="editorial-data-label" style={styles.label}>{label}</Text>}
    </View>
  );
}

export function RuledRow({children, style}: PropsWithChildren<{style?: StyleProp<ViewStyle>}>) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function DrinkCard({photo, children, style, copyStyle}: PropsWithChildren<{
  photo: ReactNode;
  style?: StyleProp<ViewStyle>;
  copyStyle?: StyleProp<ViewStyle>;
}>) {
  return <View style={[styles.card, style]}>{photo}<View style={[styles.copy, copyStyle]}>{children}</View></View>;
}

const styles = StyleSheet.create({
  statistic: {minWidth: 0, gap: 4},
  value: {fontFamily: typography.latinDisplay, fontSize: 60, lineHeight: 66, color: colors.accent},
  label: {fontFamily: typography.body, color: colors.secondary, fontSize: editorialType.dataLabel, lineHeight: 22},
  row: {flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderColor: colors.border},
  card: {minWidth: 0},
  copy: {paddingVertical: 12, gap: 4},
});
