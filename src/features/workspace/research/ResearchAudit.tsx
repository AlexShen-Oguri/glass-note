import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

import type {Locale} from '../../../domain/contracts';
import type {DisclosureWorkReview} from '../../../content/source-disclosure';
import {disclosureDimensionText, disclosureEditorialText, disclosureNoteText, disclosureStatusText, sourceDisclosureText} from '../../../i18n/source-disclosure';
import {colors, editorialType, radii} from '../../../theme/tokens';
import {Fold, ws} from '../ui';

export default function ResearchAudit({locale, review}: {locale: Locale; review: DisclosureWorkReview}) {
  return (
    <Fold title={sourceDisclosureText(locale, 'reviewTitle')}>
      <Text style={styles.boundary}>{sourceDisclosureText(locale, 'researchOnly')}</Text>
      <Text style={styles.translation}>{sourceDisclosureText(locale, 'translationReview')}</Text>
      <View style={styles.section}>
        <Text style={ws.label}>{sourceDisclosureText(locale, 'factLayer')} · {sourceDisclosureText(locale, 'completeness')}</Text>
        {review.dimensions.map((item) => (
          <View key={item.dimension} style={styles.dimension}>
            <View style={styles.dimensionTop}>
              <Text style={styles.dimensionName}>{disclosureDimensionText(locale, item.dimension)}</Text>
              <Text style={[styles.status, item.status === 'published' && styles.published, item.status === 'partial' && styles.partial]}>{disclosureStatusText(locale, item.status)}</Text>
            </View>
            <Text style={ws.muted}>{disclosureNoteText(locale, item.note)}</Text>
          </View>
        ))}
      </View>
      <View style={styles.editorial}>
        <Text style={ws.label}>{sourceDisclosureText(locale, 'editorialLayer')}</Text>
        <Text style={ws.body}>{disclosureEditorialText(locale, review.editorialNote)}</Text>
      </View>
    </Fold>
  );
}

const styles = StyleSheet.create({
  boundary: {color: colors.text, fontSize: 13, lineHeight: 21, padding: 12, borderRadius: radii.small, backgroundColor: colors.accentSoft},
  translation: {color: colors.muted, fontSize: editorialType.metadata, lineHeight: 19},
  section: {gap: 9},
  dimension: {gap: 4, paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.border},
  dimensionTop: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8},
  dimensionName: {color: colors.text, fontSize: editorialType.dataLabel, lineHeight: 20, fontWeight: '600'},
  status: {color: colors.muted, fontSize: editorialType.dataLabel, lineHeight: 20, fontWeight: '600'},
  published: {color: colors.accent},
  partial: {color: colors.accent},
  editorial: {gap: 7, padding: 12, borderRadius: radii.small, borderTopWidth: 1, borderColor: colors.border, paddingHorizontal: 0},
});
