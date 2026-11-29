import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

import type {Locale} from '../../domain/contracts';
import {OCCASIONS, SEASONS, type ContextSelection, type Occasion, type Season} from '../../domain/context/types';
import {contextText, occasionLabel, seasonLabel} from '../../i18n/context';
import {colors, editorialType, radii} from '../../theme/tokens';

function selectionSummary(locale: Locale, value: ContextSelection): string {
  const labels = [
    value.occasion ? occasionLabel(locale, value.occasion) : null,
    value.season ? seasonLabel(locale, value.season) : null,
  ].filter((label): label is string => Boolean(label));
  return labels.length ? labels.join(' · ') : contextText(locale, 'summaryOpen');
}

function ContextChoice({label, selected, onPress}: {label: string; selected: boolean; onPress: () => void}) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      aria-checked={selected}
      accessibilityRole="radio"
      accessibilityState={{checked: selected}}
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      onPress={onPress}
      style={({pressed}) => [styles.choice, selected && styles.choiceSelected, focused && styles.focused, pressed && styles.pressed]}
    >
      <View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.radioDot} /> : null}</View>
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function ContextSelector({locale, value, onApply, description, editorial=false, compact=false, inline=false}: {locale: Locale; value: ContextSelection; onApply: (value: ContextSelection) => void; description?: string;editorial?:boolean;compact?:boolean;inline?:boolean}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ContextSelection>(value);
  const openEditor = () => {
    setDraft(value);
    setOpen(true);
  };
  const cancel = () => {
    setDraft(value);
    setOpen(false);
  };
  const apply = () => {
    onApply(draft);
    setOpen(false);
  };
  const selectOccasion = (occasion?: Occasion) => setDraft((current) => ({...current, occasion}));
  const selectSeason = (season?: Season) => setDraft((current) => ({...current, season}));
  const title = contextText(locale, 'disclosureTitle');
  const summary = selectionSummary(locale, value);
  const compactLabel = value.occasion || value.season ? summary : title;

  return (
    <View style={[styles.selector,editorial&&styles.selectorEditorial,inline&&styles.selectorInline,inline&&open&&styles.selectorExpanded]}>
      <Pressable
        aria-expanded={open}
        accessibilityRole="button"
        accessibilityLabel={inline ? `${title} · ${summary}` : undefined}
        accessibilityState={{expanded: open}}
        onPress={open ? cancel : openEditor}
        style={({pressed}) => [styles.disclosure,editorial&&styles.disclosureEditorial,editorial&&compact&&styles.disclosureCompact,inline&&styles.disclosureInline,pressed && styles.pressed]}
      >
        <View style={[styles.disclosureCopy,editorial&&styles.disclosureCopyEditorial,inline&&styles.disclosureCopyInline]}>
          <View style={styles.titleLine}>
            {(!inline || !compact || open) && <Text style={[styles.title,(editorial||inline)&&styles.smallText,inline&&styles.inlineTitle]}>{title}</Text>}
            {!inline&&<Text style={[styles.optional,editorial&&styles.smallText]}>{contextText(locale, 'optional')}</Text>}
          </View>
          <Text numberOfLines={inline ? 1 : undefined} style={[styles.summary,editorial&&styles.summaryEditorial,inline&&styles.inlineSummary]}>{inline&&compact&&!open ? compactLabel : summary}</Text>
        </View>
        {inline ? <Text aria-hidden style={styles.smallText}>{open?'⌃':'⌄'}</Text> :
          <Text style={[styles.disclosureAction,editorial&&styles.smallText]}>{contextText(locale, open ? 'cancel' : 'change')} {editorial?'↗':''}</Text>}
      </Pressable>
      {open ? (
        <View style={styles.editor}>
          {description ? <Text style={styles.description}>{description}</Text> : null}
          <View style={styles.fieldGroup} accessibilityRole="radiogroup" accessibilityLabel={contextText(locale, 'occasion')}>
            <Text style={styles.fieldLabel}>{contextText(locale, 'occasion')}</Text>
            <View style={styles.choices}>
              <ContextChoice label={contextText(locale, 'anyOccasion')} selected={!draft.occasion} onPress={() => selectOccasion(undefined)} />
              {OCCASIONS.map((occasion) => <ContextChoice key={occasion} label={occasionLabel(locale, occasion)} selected={draft.occasion === occasion} onPress={() => selectOccasion(occasion)} />)}
            </View>
          </View>
          <View style={styles.fieldGroup} accessibilityRole="radiogroup" accessibilityLabel={contextText(locale, 'season')}>
            <Text style={styles.fieldLabel}>{contextText(locale, 'season')}</Text>
            <View style={styles.choices}>
              <ContextChoice label={contextText(locale, 'anySeason')} selected={!draft.season} onPress={() => selectSeason(undefined)} />
              {SEASONS.map((season) => <ContextChoice key={season} label={seasonLabel(locale, season)} selected={draft.season === season} onPress={() => selectSeason(season)} />)}
            </View>
          </View>
          <View testID="context-actions" style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={cancel} style={({pressed}) => [styles.cancel, pressed && styles.pressed]}><Text style={styles.cancelText}>{contextText(locale, 'cancel')}</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={apply} style={({pressed}) => [styles.apply, pressed && styles.pressed]}><Text style={styles.applyText}>{contextText(locale, 'apply')}</Text></Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  selector: {width: '100%', marginTop: 20, borderTopWidth: 1, borderTopColor: colors.border, borderBottomWidth: 1, borderBottomColor: colors.border},
  selectorEditorial:{maxWidth:820,marginTop:0,marginBottom:6},
  selectorInline:{width:'auto',minWidth:0,maxWidth:'100%',marginTop:0,borderTopWidth:0,borderBottomWidth:0},
  selectorExpanded:{width:'100%'},
  disclosureInline:{minHeight:44,minWidth:44,justifyContent:'flex-start',gap:4,paddingVertical:4},
  disclosureCopyInline:{flexBasis:'auto',flexGrow:0,flexShrink:1,flexDirection:'row',alignItems:'baseline',gap:7},
  inlineTitle:{whiteSpace:'nowrap'} as never,
  inlineSummary:{marginTop:0,color:colors.accent,flexShrink:1,minWidth:0,whiteSpace:'nowrap'} as never,
  disclosureEditorial:{minHeight:44,paddingVertical:8},
  disclosureCompact:{minHeight:44,paddingVertical:5},
  disclosureCopyEditorial:{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',gap:10,flexWrap:'wrap'},
  smallText:{fontSize:editorialType.control,lineHeight:20,fontWeight:'400',color:colors.muted},
  summaryEditorial:{fontSize:editorialType.control,lineHeight:20,marginTop:0,color:colors.accent},
  disclosure: {minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingVertical: 9},
  disclosureCopy: {flex: 1, minWidth: 0},
  titleLine: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8, rowGap: 2},
  title: {color: colors.text, fontSize: editorialType.control, lineHeight: 21, fontWeight: '700'},
  optional: {color: colors.muted, fontSize: editorialType.control, lineHeight: 18},
  summary: {color: colors.secondary, fontSize: editorialType.control, lineHeight: 19, marginTop: 2},
  disclosureAction: {color: colors.accent, fontSize: editorialType.control, lineHeight: 19, fontWeight: '700'},
  editor: {paddingBottom: 18, gap: 20},
  description: {color: colors.secondary, fontSize: 14, lineHeight: 22, maxWidth: 650},
  fieldGroup: {gap: 8},
  fieldLabel: {color: colors.text, fontSize: editorialType.dataLabel, lineHeight: 19, fontWeight: '800'},
  choices: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  choice: {minHeight: 44, minWidth: 44, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.controlBorder, borderRadius: radii.pill},
  choiceSelected: {borderColor: colors.accent, backgroundColor: colors.accentSoft},
  focused: {borderColor: colors.accent},
  pressed: {opacity: 0.7},
  radio: {width: 16, height: 16, borderWidth: 1, borderColor: colors.secondary, borderRadius: 8, alignItems: 'center', justifyContent: 'center'},
  radioSelected: {borderColor: colors.accent},
  radioDot: {width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent},
  choiceText: {color: colors.secondary, fontSize: editorialType.control, lineHeight: 19, flexShrink: 1},
  choiceTextSelected: {color: colors.text, fontWeight: '700'},
  actions: {flexDirection: 'row', alignItems: 'stretch', gap: 8, paddingTop: 2, alignSelf: 'flex-end', width: '100%', maxWidth: 360},
  cancel: {flex: 1, minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.controlBorder},
  cancelText: {textAlign: 'center', color: colors.secondary, fontSize: editorialType.control, lineHeight: 20, fontWeight: '700'},
  apply: {flex: 1, minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.accent, backgroundColor: colors.accent},
  applyText: {textAlign: 'center', color: colors.onAccent, fontSize: editorialType.control, lineHeight: 20, fontWeight: '800'},
});
