import React, {useState} from 'react';
import {ScrollView, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle} from 'react-native';
import {colors, editorialType, typography} from '../../theme/tokens';

const minimumColumnWidth = 208;

export function ComparisonTable({label, scrollHint, columns, children}: {
  label: string;
  scrollHint: string;
  columns: number;
  children: React.ReactNode;
}) {
  const [viewport, setViewport] = useState(0);
  const {fontScale} = useWindowDimensions();
  const minimumWidth = columns * minimumColumnWidth * Math.max(1, fontScale);
  const width = Math.max(viewport, minimumWidth);
  const scrolls = viewport > 0 && viewport < minimumWidth;
  return (
    <View style={styles.viewport} onLayout={event => setViewport(event.nativeEvent.layout.width)}>
      {scrolls && <Text style={styles.hint}>↔ {scrollHint}</Text>}
      <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={scrolls} accessibilityLabel={label}
        tabIndex={scrolls ? 0 : undefined} style={styles.scroller} contentContainerStyle={styles.scrollContent}>
        <View accessibilityLabel={label} role="table" style={[styles.table, {width}]}>{children}</View>
      </ScrollView>
    </View>
  );
}

export function ComparisonRow({label, children}: {label?: string; children: React.ReactNode}) {
  if (!label) return <View role="row" style={styles.row}>{children}</View>;
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View role="row" aria-label={label} style={styles.row}>{children}</View>
    </View>
  );
}

export function ComparisonCell({header, children, style}: {
  header?: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View role={header ? 'columnheader' : 'cell'} style={[styles.cell, header && styles.header, style]}>{children}</View>;
}

export const comparisonType = StyleSheet.create({
  title: {color: colors.text, fontFamily: typography.display, fontSize: 18, lineHeight: 25},
  label: {color: colors.muted, fontSize: editorialType.dataLabel, lineHeight: 20},
  value: {color: colors.secondary, fontFamily: typography.body, fontSize: 15, lineHeight: 23, fontVariant: ['tabular-nums']},
  number: {color: colors.text, fontFamily: typography.body, fontSize: 18, lineHeight: 26, fontVariant: ['tabular-nums']},
  change: {backgroundColor: colors.accentSoft},
  changeText: {color: colors.accent},
});

const styles = StyleSheet.create({
  viewport: {width: '100%', minWidth: 0, gap: 6},
  scroller: {width: '100%', maxWidth: '100%'},
  scrollContent: {paddingBottom: 4},
  table: {borderTopWidth: 1, borderLeftWidth: 1, borderColor: colors.border, backgroundColor: colors.background},
  row: {flexDirection: 'row', alignItems: 'stretch', borderBottomWidth: 1, borderColor: colors.border},
  field: {gap: 0},
  fieldLabel: {paddingHorizontal: 14, paddingVertical: 7, color: colors.muted, fontSize: editorialType.dataLabel, lineHeight: 20, borderBottomWidth: 1, borderRightWidth: 1, borderColor: colors.border},
  cell: {flex: 1, minWidth: 0, padding: 14, gap: 5, borderRightWidth: 1, borderColor: colors.border},
  header: {backgroundColor: colors.panel, gap: 8},
  hint: {color: colors.accent, fontSize: editorialType.dataLabel, lineHeight: 20},
});
