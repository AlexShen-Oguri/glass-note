import {DrinkName} from '../names/OriginalName';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {Link, router, useIsFocused} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';

import {catalogue} from '../../content/catalogue';
import {contextEvidence} from '../../content/context-evidence';
import {bottles} from '../../content/bottles';
import {mergeOwnedPantry,type OwnedVersionMatch} from '../../domain/ingredients/presence';
import {rankForPantry,diversifyPantryResults} from '../../domain/guided/pantry-ranking';
import {pantryAccess,needsPantryPrompt,type PantryAccess} from '../../domain/guided/mode';
import {usePantry} from '../../platform/PantryProvider';
import {useBottles} from '../../platform/BottleProvider';
import {guidedFlowText} from '../../i18n/guided-flow';
import {MotionTransition} from '../motion';
import {motionData} from '../motion/attributes';
import {useSceneTransition} from '../motion/SceneTransition';
import {MotionResults} from '../motion/Results';
import {MotionSelection,MotionSelectionRule,MotionSelectionSummary} from '../motion/Selection';
import type {
  Approachability,
  Exclusion,
  Flavour,
  Locale,
  SearchQuery,
  Strength,
  Taste,
} from '../../domain/contracts';
import type {GuidedAction, GuidedField, GuidedSession} from '../../domain/guided/types';
import {diversifyContextResults, rankForContext} from '../../domain/context';
import type {ContextResult, ContextSelection} from '../../domain/context/types';
import {emptyTasteState, prepareTasteRanking} from '../../domain/taste';
import {resultsLayout} from '../../domain/guided/results-layout';
import {useTaste} from '../../platform/TasteProvider';
import {tm} from '../../i18n/taste';
import {contextText, occasionLabel, seasonLabel} from '../../i18n/context';
import {TasteReasons} from './TasteReasons';
import {gr, type GuidedRefinementKey} from '../../i18n/guidedRefinement';
import type {UiKey} from '../../i18n/keys';
import {lib} from '../../i18n/library';
import {t} from '../../i18n/ui';
import {media} from '../../media';
import {useApp} from '../../platform/AppProvider';
import {colors, editorialLayout, editorialType, guidedOptionColors, radii, typography} from '../../theme/tokens';
import {PhotoFrame, isCompactViewport, serif, useViewport} from '../discovery/components';
import {Heading,PageHeader} from '../navigation/Heading';
import {ContextReasons, ContextSelector} from '../context';
import {GuidedReveal} from './GuidedReveal';
import {GuidedMatch} from './GuidedMatch';
import {Button} from '../workspace/controls';
import {flowText} from '../../i18n/editorial-flow';
import {makingText} from '../../i18n/making';

type GuidedAppState = ReturnType<typeof useApp> & {
  guided: GuidedSession;
  dispatchGuided: React.Dispatch<GuidedAction>;
};

const emptySubmittedQuery: SearchQuery = {};
const noTasteMemory = emptyTasteState();
const emptyContext: ContextSelection = {};

const stableWebScrollGutter=Platform.OS==='web'
  ? ({scrollbarGutter:'stable'} as unknown as React.ComponentProps<typeof ScrollView>['style'])
  : undefined;

interface StepOption {
  value: string;
  labelKey: UiKey;
  noteKey?: UiKey;
  exampleKey?: GuidedRefinementKey;
}

interface StepDefinition {
  field: Exclude<GuidedField, 'excluded'>;
  nameKey: GuidedRefinementKey;
  titleKey: UiKey;
  hintKey: UiKey;
  multi: boolean;
  options: StepOption[];
}

const STEPS: StepDefinition[] = [
  {
    field: 'flavours',
    nameKey: 'stepAromas',
    titleKey: 'guidedFlavoursTitle',
    hintKey: 'guidedFlavoursHint',
    multi: true,
    options: (['citrus', 'fruit', 'floral', 'herbal', 'spice', 'coffee'] satisfies Flavour[]).map((value) => ({value, labelKey: `flavour.${value}` as UiKey, exampleKey: `${value}Example` as GuidedRefinementKey})),
  },
  {
    field: 'tastes',
    nameKey: 'stepPalate',
    titleKey: 'guidedTastesTitle',
    hintKey: 'guidedTastesHint',
    multi: true,
    options: (['sour', 'sweet', 'bitter', 'dry', 'creamy', 'refreshing'] satisfies Taste[]).map((value) => ({value, labelKey: `taste.${value}` as UiKey, exampleKey: `${value}Example` as GuidedRefinementKey})),
  },
  {
    field: 'strengths',
    nameKey: 'stepStrength',
    titleKey: 'guidedStrengthTitle',
    hintKey: 'guidedStrengthHint',
    multi: false,
    options: (['none', 'low', 'medium', 'strong'] satisfies Strength[]).map((value) => ({value, labelKey: `strength.${value}` as UiKey})),
  },
  {
    field: 'approachability',
    nameKey: 'stepFirstSip',
    titleKey: 'guidedApproachTitle',
    hintKey: 'guidedApproachHint',
    multi: false,
    options: [
      {value: 'gentle' satisfies Approachability, labelKey: 'approach.gentle', noteKey: 'guidedGentleNote'},
      {value: 'balanced' satisfies Approachability, labelKey: 'approach.balanced', noteKey: 'guidedBalancedNote'},
      {value: 'bold' satisfies Approachability, labelKey: 'approach.bold', noteKey: 'guidedBoldNote'},
    ],
  },
];

const EXCLUSIONS: Array<{value: Exclusion; labelKey: UiKey}> = [
  {value: 'egg', labelKey: 'exclude.egg'},
  {value: 'dairy', labelKey: 'exclude.dairy'},
  {value: 'gin', labelKey: 'base.gin'},
  {value: 'rum', labelKey: 'base.rum'},
  {value: 'tequila', labelKey: 'base.tequila'},
  {value: 'whiskey', labelKey: 'base.whiskey'},
  {value: 'vodka', labelKey: 'base.vodka'},
  {value: 'brandy', labelKey: 'base.brandy'},
  {value: 'mezcal', labelKey: 'base.mezcal'},
  {value: 'cachaca', labelKey: 'base.cachaca'},
  {value: 'grappa', labelKey: 'base.grappa'},
];

function selectedValues(query: SearchQuery, field: StepDefinition['field']): string[] {
  return (query[field] ?? []) as string[];
}

function exclusionLabel(value: Exclusion, locale: Locale): string {
  return t(locale, value === 'egg' || value === 'dairy' ? `exclude.${value}` as UiKey : `base.${value}` as UiKey);
}

function preferenceGroups(query: SearchQuery, context: ContextSelection, locale: Locale) {
  const groups = [
    {key: 'flavours', name: gr(locale, 'stepAromas'), labels: query.flavours?.map((value) => t(locale, `flavour.${value}` as UiKey)) ?? []},
    {key: 'tastes', name: gr(locale, 'stepPalate'), labels: query.tastes?.map((value) => t(locale, `taste.${value}` as UiKey)) ?? []},
    {key: 'strengths', name: gr(locale, 'stepStrength'), labels: query.strengths?.map((value) => t(locale, `strength.${value}` as UiKey)) ?? []},
    {key: 'approachability', name: gr(locale, 'stepFirstSip'), labels: query.approachability?.map((value) => t(locale, `approach.${value}` as UiKey)) ?? []},
    {key: 'excluded', name: t(locale, 'exclude'), labels: query.excluded?.map((value) => exclusionLabel(value, locale)) ?? []},
  ];
  const contextLabels = [
    context.occasion ? occasionLabel(locale, context.occasion) : null,
    context.season ? seasonLabel(locale, context.season) : null,
  ].filter((label): label is string => Boolean(label));
  groups.push({key: 'context', name: contextText(locale, 'disclosureTitle'), labels: contextLabels});
  return groups.filter(({labels}) => labels.length > 0);
}

function SelectionSummary({query, context, locale, compact = false, inline=false, onEditContext}: {query: SearchQuery; context: ContextSelection; locale: Locale; compact?: boolean;inline?:boolean; onEditContext?: () => void}) {
  const groups = preferenceGroups(query, context, locale);
  return (
    <View {...motionData({motionSummary: ''})} style={[styles.summary, compact && styles.summaryCompact,inline&&styles.summaryInline]}>
      <Text style={styles.summaryLabel}>{gr(locale, 'preferenceProfile')}</Text>
      {groups.length ? <MotionSelectionSummary changeKey={JSON.stringify(groups.map(group=>[group.key,group.labels]))} style={[styles.summaryGroups,inline&&styles.summaryGroupsInline]}>{groups.map((group, index) => (
        <View key={group.key} style={styles.summaryGroup}>
          <Text style={styles.summaryGroupName}>{String(index + 1).padStart(2, '0')} / {group.name}</Text>
          <View style={styles.summaryItems}>{group.labels.map((label) => <Text key={`${group.key}-${label}`} style={styles.summaryItem}>{label}</Text>)}</View>
          {group.key === 'context' && onEditContext ? <Pressable accessibilityRole="button" onPress={onEditContext} style={({pressed}) => [styles.summaryEdit, pressed && styles.pressed]}><Text style={styles.summaryEditText}>{contextText(locale, 'change')}</Text></Pressable> : null}
        </View>
      ))}</MotionSelectionSummary> : <Text style={styles.summaryOpen}>{t(locale, 'guidedOpen')}</Text>}
    </View>
  );
}

function TasteMemorySettings({
  taste,
  locale,
  useMemory,
  onToggle,
  compact,
}: {
  taste: ReturnType<typeof useTaste>;
  locale: Locale;
  useMemory: boolean;
  onToggle: () => void;
  compact: boolean;
}) {
  const [detailsOpen, setDetailsOpen] = useState(!compact);
  if (!taste.hydrated || taste.savedState.entries.length === 0) return null;
  const title = tm(locale, 'memoryTitle');
  return (
    <View style={[styles.memorySettings, compact && styles.memorySettingsCompact]}>
      {compact ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{expanded: detailsOpen}}
          onPress={() => setDetailsOpen((open) => !open)}
          style={({pressed}) => [styles.memorySettingsHeading, pressed && styles.pressed]}
        >
          <Text style={styles.memorySettingsTitle}>{title}</Text>
          <Text style={styles.memorySettingsGlyph}>{detailsOpen ? '−' : '+'}</Text>
        </Pressable>
      ) : <Text style={styles.memorySettingsTitle}>{title}</Text>}
      <View style={styles.memoryControls}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{checked: useMemory}}
          {...(Platform.OS==='web'?{
            'aria-checked':useMemory,
            onKeyDown:(event:React.KeyboardEvent<HTMLElement>)=>{
              // RN Web handles Enter, but only activates Space for button roles.
              if(event.key===' '){event.preventDefault();if(!event.repeat)onToggle();}
            },
          }:{})}
          onPress={onToggle}
          style={({pressed}) => [styles.memoryToggle, useMemory && styles.memoryToggleActive, pressed && styles.pressed]}
        >
          <Text style={[styles.memoryToggleText, useMemory && styles.memoryToggleTextActive]}>{useMemory ? '✓ ' : ''}{tm(locale, 'useMemory')}</Text>
        </Pressable>
        {(!compact || detailsOpen) ? (
          <Link href="/taste" asChild>
            <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.memoryManage])}>
              <Text style={styles.memoryManageText}>{tm(locale, 'manageMemory')} ↗</Text>
            </Pressable>
          </Link>
        ) : null}
      </View>
      {(!compact || detailsOpen) ? (
        <>
          <Text style={styles.memoryHint}>{tm(locale, 'memoryHint')}</Text>
          <Text accessibilityLiveRegion="polite" style={styles.memoryStatus}>{tm(locale, useMemory ? 'memoryApplied' : 'memoryOff')}</Text>
        </>
      ) : null}
    </View>
  );
}

function TasteStorageNotice({taste, locale}: {taste: ReturnType<typeof useTaste>; locale: Locale}) {
  if (!taste.error && taste.hydrated) return null;
  if (!taste.hydrated && !taste.error) {
    return <Text accessibilityLiveRegion="polite" style={styles.memoryLoading}>{tm(locale, 'loading')}</Text>;
  }
  return (
    <View style={styles.memoryNotice}>
      <Text accessibilityRole="alert" style={styles.memoryNoticeText}>{tm(locale, taste.error === 'read' ? 'storageReadError' : 'storageWriteError')}</Text>
      <Pressable accessibilityRole="button" disabled={taste.saving} onPress={() => void taste.retry()} style={({pressed}) => [styles.memoryRetry, pressed && styles.pressed]}>
        <Text style={styles.memoryRetryText}>{tm(locale, taste.saving ? 'retrying' : 'retry')}</Text>
      </Pressable>
    </View>
  );
}

function OptionCard({label, note, selected, compact, short=false, selectedText, dot, onPress,feedbackKey}: {feedbackKey?:string;label: string; note?: string; selected: boolean; compact: boolean;short?:boolean; dot:string; selectedText: string; onPress: () => void}) {
  const [hovered,setHovered]=useState(false);
  return (
    <Pressable {...motionData({motionPart:'option'})}
      accessibilityRole="button"
      accessibilityState={{selected}}
      aria-pressed={selected}
      onPress={onPress}
      onHoverIn={()=>setHovered(true)}
      onHoverOut={()=>setHovered(false)}
      style={({pressed}) => [styles.option, compact && styles.optionCompact, short&&styles.optionShort, selected && styles.optionSelected, pressed && styles.pressed]}
    >
      <MotionSelectionRule selected={selected} feedbackKey={feedbackKey} pointerEvents="none" style={styles.optionSelectedRule}/>
      {selected?<View pointerEvents="none" style={[styles.optionAccentRule,compact&&styles.optionAccentRuleCompact]}/>:null}
      <View pointerEvents="none" style={[styles.optionDot,{backgroundColor:dot}]}/>
      <View style={styles.optionCopy}>
        <View style={styles.optionTitleLine}>
          <Text style={[styles.optionLabel,(compact||short)&&styles.optionLabelSmall, hovered&&!selected&&{color:colors.accent}, selected && styles.optionLabelSelected]}>{label}</Text>
          {selected ? <Text style={styles.selectedBadge}>{selectedText}</Text> : null}
        </View>
        {note ? <Text style={[styles.optionNote,(compact||short)&&styles.optionNoteSmall, selected && styles.optionNoteSelected]}>{note}</Text> : null}
      </View>
      <MotionSelection selected={selected} feedbackKey={feedbackKey} style={[styles.optionIndicator, compact && styles.optionIndicatorCompact, selected && styles.optionIndicatorSelected]}><Text aria-hidden style={[styles.optionCheck, selected && styles.optionCheckSelected]}>{selected ? '✓' : ''}</Text></MotionSelection>
    </Pressable>
  );
}

function Progress({guided, locale, dispatch, compact}: {guided: GuidedSession; locale: Locale; dispatch: React.Dispatch<GuidedAction>; compact: boolean}) {
  const goBackTo = (target: number) => {
    dispatch({type: 'review', step: target});
  };
  return (
    <View {...motionData({motionPart:'progress',motionProgress:''})} style={[styles.progressLine, compact && styles.progressLineCompact]}>
      <Text style={styles.stepNumber}>{String(guided.step + 1).padStart(2, '0')}<Text style={styles.stepTotal}> / 04</Text></Text>
    <View style={styles.progress}>
      {STEPS.map((item, index) => {
        const completed = index < guided.step;
        const current = index === guided.step;
        return (
          <Pressable
            key={item.field}
            accessibilityRole={completed ? 'button' : undefined}
            accessibilityLabel={completed ? `${gr(locale, 'reviewStep')}: ${gr(locale, item.nameKey)}` : gr(locale, item.nameKey)}
            accessibilityState={{disabled: index > guided.step, selected: current}}
            disabled={!completed}
            onPress={() => goBackTo(index)}
            style={[styles.progressStep, (completed || current) && styles.progressStepReached]}
          >
            <View style={[styles.progressSegment, (completed || current) && styles.progressSegmentActive, current && styles.progressSegmentCurrent]} />
            <View style={styles.progressLabelLine}>
              <Text style={styles.progressIndex}>{index+1}</Text>
              <Text style={[styles.progressLabel, (completed || current) && styles.progressTextReached]}>{gr(locale, item.nameKey)}</Text>
              {completed && !compact ? <Text style={styles.progressEdit}>↙</Text> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
    </View>
  );
}

function matchedLabels(query: SearchQuery, version: NonNullable<(typeof catalogue.versions)[number]>, locale: Locale): string[] {
  const labels: string[] = [];
  query.flavours?.filter((value) => version.flavours.includes(value)).forEach((value) => labels.push(t(locale, `flavour.${value}` as UiKey)));
  query.tastes?.filter((value) => version.tastes.includes(value)).forEach((value) => labels.push(t(locale, `taste.${value}` as UiKey)));
  if (version.strength && query.strengths?.includes(version.strength)) labels.push(t(locale, `strength.${version.strength}` as UiKey));
  if (version.approachability && query.approachability?.includes(version.approachability)) labels.push(t(locale, `approach.${version.approachability}` as UiKey));
  return labels;
}

type GuidedResult = ContextResult & {pantryMatch?:OwnedVersionMatch};
function ResultCard({result, locale, query, contextActive, onHide, cardWidth, hero, mobile, index}: {result: GuidedResult; locale: Locale; query: SearchQuery; contextActive: boolean; onHide: () => void; cardWidth: number;hero:boolean;mobile:boolean;index:number}) {
  const cocktail = catalogue.cocktails.find((item) => item.id === result.cocktailId);
  if (!cocktail) return null;
  const asset = media[cocktail.id];
  const version = catalogue.versions.find((item) => item.id === result.selectedVersionId);
  const matches = version ? matchedLabels(query, version, locale) : [];
  const avoided = query.excluded?.map((value) => exclusionLabel(value, locale)) ?? [];
  return (
    <View {...motionData({motionItem: cocktail.id})} style={[styles.resultWrap, {width: cardWidth}]}>
      <Link
        href={{pathname: '/cocktails/[id]', params: {id: cocktail.id, version: result.selectedVersionId, from: 'customize'}} as never}
        asChild
      >
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${cocktail.name[locale]}. ${t(locale, 'viewRecipe')}`}
          style={StyleSheet.flatten([styles.resultCard, hero && !mobile && styles.resultCardHero])}
        >
          <View {...motionData({motionPhoto: cocktail.id,...(index===0?{guidedResultPhoto:cocktail.id}:{})})} style={[styles.resultPhoto,hero && !mobile && styles.resultPhotoHero]}>
              <PhotoFrame asset={asset} locale={locale} ratio={hero ? 1 : 4 / 3} thumbnail={!hero} borderRadius={0} />
            <Text accessible={false} pointerEvents="none" style={styles.resultNumber}>{String(index+1).padStart(2,'0')}</Text>
          </View>
          <View style={[styles.resultCopy,hero && !mobile && styles.resultCopyHero]}>
            <Text style={styles.resultMeta}>{t(locale, cocktail.category as UiKey)} · {t(locale, 'guidedMatchReason')}</Text>
            <DrinkName level={2} style={[styles.resultName,mobile&&styles.resultNameMobile,hero&&styles.resultNameHero]} cocktail={cocktail} locale={locale}/>
            <Text style={styles.resultDescription}>{cocktail.description[locale]}</Text>
            {result.pantryMatch ? <View style={styles.ownedSummary}>
              <Text style={styles.ownedHeading}>{guidedFlowText(locale,result.pantryMatch.baseReady?'baseReady':'baseMissing')}</Text>
              <Text style={styles.ownedText}>{result.pantryMatch.missingIngredientIds.length
                ? guidedFlowText(locale,'missing',{count:result.pantryMatch.missingIngredientIds.length,ingredients:result.pantryMatch.missingIngredientIds.map(id=>catalogue.ingredients.find(item=>item.id===id)?.name[locale]??id).join(' · ')})
                : guidedFlowText(locale,'ready')}</Text>
              {(result.pantryMatch.unconfirmedBrands.length>0||result.pantryMatch.preparationNeedsReview) ? <Text style={styles.ownedNote}>{guidedFlowText(locale,'reviewDetails')}</Text> : null}
            </View> : null}
            <View style={styles.matchPanel}>
              <Text style={styles.matchTitle}>{gr(locale, 'matchesThese')}</Text>
              {matches.length ? <View style={styles.matchChips}>{matches.map((label) => <Text key={label} style={styles.matchChip}>✓ {label}</Text>)}</View> : <Text style={styles.matchOpen}>{contextActive ? contextText(locale, result.contextScore > 0 ? 'contextRankedMatch' : 'contextBaseMatch') : gr(locale, 'openMatch')}</Text>}
              {avoided.length ? <Text style={styles.avoidedText}>{gr(locale, 'keepsOut')}: {avoided.join(' · ')}</Text> : null}
            </View>
            <Text style={styles.resultLink}>{t(locale, 'viewRecipe')} ↗</Text>
          </View>
        </Pressable>
      </Link>
      <TasteReasons result={result} locale={locale} />
      {contextActive ? <ContextReasons locale={locale} reasons={result.contextReasons} /> : null}
      <Pressable accessibilityRole="button" accessibilityLabel={`${contextText(locale, 'notThisOne')}: ${cocktail.name[locale]}`} onPress={onHide} style={({pressed}) => [styles.hideResult, pressed && styles.pressed]}>
        <Text style={styles.hideResultText}>{contextText(locale, 'notThisOne')}</Text>
      </Pressable>
    </View>
  );
}

function StepActions({guided, dispatch, locale}: {guided:GuidedSession;dispatch:React.Dispatch<GuidedAction>;locale:Locale}) {
  const labels=preferenceGroups(guided.draft,guided.contextDraft??emptyContext,locale).flatMap(group=>group.labels);
  return <View {...motionData({motionActions:''})} style={styles.stepActions}>
    <Text {...motionData({motionSummary:''})} accessibilityLiveRegion="polite" style={styles.selectionSummary}>
      {flowText(locale,'picked')} · {labels.length?labels.join(' · '):t(locale,'guidedOpen')}
    </Text>
    <View testID="guided-step-actions" style={styles.pillRow}>
      <Button pill style={styles.pill} label={guided.step===0?t(locale,'back'):makingText(locale,'previous')}
        onPress={()=>dispatch(guided.step===0?{type:'set-mode',mode:null}:{type:'back'})}/>
      <Button pill style={styles.pill} label={t(locale,'guidedSkip')} onPress={()=>dispatch({type:'skip'})}/>
      <Button pill primary style={styles.pill} label={t(locale,guided.step===3?'guidedReveal':'guidedNext')+' →'}
        onPress={()=>dispatch({type:guided.step===3?'begin':'next'})}/>
    </View>
  </View>;
}

function ModeChoice({locale,dispatch,compact}:{locale:Locale;dispatch:React.Dispatch<GuidedAction>;compact:boolean}) {
  const {run}=useSceneTransition();
  return <View style={[styles.entrySpread,compact&&styles.chooseLayoutCompact]}>
    <View style={[styles.modeIntro,compact&&styles.modeIntroCompact]}>
    <PageHeader latinTitle="Your Glass" localTitle={guidedFlowText(locale,'modeTitle')} locale={locale} subtitle={guidedFlowText(locale,'modeHint')} compact/>

    <View {...motionData({motionPart: 'options'})} style={[styles.modeChoices,compact&&styles.modeChoicesCompact]}>
      {(['drink','make'] as const).map(mode=><Pressable {...motionData({motionPart:'entry'})} key={mode} accessibilityRole="button" onPress={()=>dispatch({type:'set-mode',mode})} style={({pressed})=>[styles.modeChoice,pressed&&styles.pressed]}>
        <View {...motionData({nightRule:''})} pointerEvents="none" style={styles.modeRule}/>
        <View style={styles.modeEntryLine}><Text style={styles.modeIndex}>{mode==='drink'?'01':'02'}</Text><Text style={styles.modeName}>{guidedFlowText(locale,mode)}</Text><View {...motionData({nightArrow:''})} style={styles.modeArrowTrack}><Text style={styles.modeArrow}>↗</Text></View></View>
        <Text style={styles.modeHint}>{guidedFlowText(locale,mode==='drink'?'drinkHint':'makeHint')}</Text>
      </Pressable>)}
    </View>
    <Pressable accessibilityRole="button" onPress={()=>run(()=>router.replace('/'),{label:'此刻',direction:-1})} style={styles.secondaryAction}><Text style={styles.secondaryActionText}>{t(locale,'back')}</Text></Pressable>
    </View>
    {!compact&&<View style={styles.entryPhoto}><PhotoFrame asset={media['clover-club']} locale={locale} ratio={4 / 5} borderRadius={0}/></View>}
  </View>;
}

function PantryGate({locale,access,onRetry,onContinue,onDrink}:{locale:Locale;access:PantryAccess;onRetry:()=>void;onContinue:()=>void;onDrink:()=>void}) {
  const compact=isCompactViewport(useViewport());
  return <View style={[styles.modeIntro,compact&&styles.modeIntroCompact]}>
    <Heading level={1} style={styles.questionTitle}>{guidedFlowText(locale,access==='empty'?'emptyTitle':access==='error'?'pantryError':'pantryLoading')}</Heading>

    {access==='empty'?<>
      <Text style={styles.questionHint}>{guidedFlowText(locale,'emptyBody')}</Text>
      <View testID="guided-gate-actions" style={styles.gateActions}>
        <Pressable accessibilityRole="link" onPress={()=>router.push('/pantry')} style={[styles.primaryAction,styles.gateAction,styles.gatePrimaryAction]}><Text style={styles.primaryActionText}>{guidedFlowText(locale,'addIngredients')}</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={onContinue} style={[styles.secondaryAction,styles.gateAction]}><Text style={styles.secondaryActionText}>{guidedFlowText(locale,'chooseFirst')}</Text></Pressable>
      </View>
    </>:access==='error'?<View testID="guided-gate-actions" style={styles.gateActions}><Pressable accessibilityRole="button" onPress={onRetry} style={[styles.secondaryAction,styles.gateAction]}><Text style={styles.secondaryActionText}>{guidedFlowText(locale,'retry')}</Text></Pressable><Pressable accessibilityRole="button" onPress={onDrink} style={[styles.secondaryAction,styles.gateAction]}><Text style={styles.secondaryActionText}>{guidedFlowText(locale,'switchDrink')}</Text></Pressable></View>:null}
  </View>;
}

function ChoosingView({
  guided,
  dispatch,
  locale,
  compact,
  memorySettings,
  match,
  count,
}: {
  guided: GuidedSession;
  dispatch: React.Dispatch<GuidedAction>;
  locale: Locale;
  compact: boolean;
  memorySettings?: React.ReactNode;
  match?: GuidedResult;
  count: number;
}) {
  const step = STEPS[guided.step] ?? STEPS[0]!;
  const viewport=useViewport(), short=!compact&&viewport.height<=800;
  const selected = selectedValues(guided.draft, step.field);
  const [exclusionsOpen, setExclusionsOpen] = useState(false);
  const cocktail=catalogue.cocktails.find(item=>item.id===match?.cocktailId);
  const version=catalogue.versions.find(item=>item.id===match?.selectedVersionId);
  const photo=<GuidedMatch cocktail={cocktail} version={version} asset={cocktail&&media[cocktail.id]} count={count} locale={locale}
    compact={compact}/>;
  return (
    <View style={[styles.chooseLayout, compact && styles.chooseLayoutCompact,short&&styles.chooseLayoutShort]}>
      <View {...motionData({guidedQuestion: ''})} style={[styles.questionPane, compact && styles.questionPaneCompact,short&&styles.questionPaneShort]}>
        <View style={compact ? styles.progressCompact : undefined}><Progress guided={guided} locale={locale} dispatch={dispatch} compact={compact} /></View>
        <View {...motionData({motionPart: 'title'})}><Heading level={1} accessibilityLiveRegion="polite" style={[styles.questionTitle,{fontSize:Math.min(74,Math.max(47,viewport.width*.045)),lineHeight:Math.min(90,Math.max(57,viewport.width*.055))}, compact && styles.questionTitleCompact,short&&styles.questionTitleShort]}>{t(locale, step.titleKey)}</Heading></View>
        <View {...motionData({motionPart: 'copy'})}>
          <Text style={[styles.questionHint,short&&styles.questionHintShort,compact&&styles.questionHintCompact]}>{t(locale, step.hintKey)}</Text>
          <Text style={[styles.selectionHint,short&&styles.selectionHintShort]}>{t(locale, step.multi ? 'guidedMultiHint' : 'guidedSingleHint')}</Text>
        </View>

        {compact&&photo}
        {guided.step === 0 ? <ContextSelector editorial compact={compact||short} locale={locale} value={guided.contextDraft ?? {}} onApply={(selection) => dispatch({type: 'set-context', selection})} /> : null}
        <View {...motionData({motionPart: 'options'})} style={[styles.options, compact && styles.optionsCompact,short&&styles.optionsShort]}>
          {step.options.map((option,index) => (
            <OptionCard
              key={option.value}
              label={t(locale, option.labelKey)}
              dot={guidedOptionColors[index]!}
              note={option.exampleKey ? gr(locale, option.exampleKey) : option.noteKey ? t(locale, option.noteKey)
                : step.field==='strengths'?flowText(locale,strengthNotes[option.value as Strength]):undefined}
              selected={selected.includes(option.value)}
              feedbackKey={selected.join('|')}
              compact={compact}
              short={short}
              selectedText={gr(locale, 'selected')}
              onPress={() => dispatch({type: 'toggle', field: step.field, value: option.value})}
            />
          ))}
        </View>
        <Text accessibilityLiveRegion="polite" style={styles.selectionFeedback}>{selected.length ? `${selected.length} · ${gr(locale, 'selected')}` : ' '}</Text>
        {guided.step === 0 || guided.step === 3 ? (
          <View style={[styles.exclusions, compact && styles.exclusionsCompact]}>
            {compact || guided.step===0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{expanded: exclusionsOpen}}
                onPress={() => setExclusionsOpen((open) => !open)}
                style={({pressed}) => [styles.exclusionHeading, pressed && styles.pressed]}
              >
                <Text style={styles.exclusionTitle}>{t(locale, 'guidedExclusions')}</Text>
                <Text style={styles.optional}>{t(locale, 'guidedOptional')} {exclusionsOpen ? '−' : '+'}</Text>
              </Pressable>
            ) : (
              <View style={styles.exclusionHeading}>
                <Heading level={2} style={styles.exclusionTitle}>{t(locale, 'guidedExclusions')}</Heading>
                <Text style={styles.optional}>{t(locale, 'guidedOptional')}</Text>
              </View>
            )}
            {(!compact&&guided.step===3) || exclusionsOpen ? <View style={styles.exclusionChips}>
              {EXCLUSIONS.map((option) => {
                const active = guided.draft.excluded?.includes(option.value) ?? false;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{selected: active}}
                    onPress={() => dispatch({type: 'toggle', field: 'excluded', value: option.value})}
                    style={[styles.exclusionChip, active && styles.exclusionChipActive]}
                  >
                    <Text style={[styles.exclusionChipText, active && styles.exclusionChipTextActive]}>{t(locale, option.labelKey)}</Text>
                  </Pressable>
                );
              })}
            </View> : null}
          </View>
        ) : null}
        {memorySettings}
        <StepActions guided={guided} dispatch={dispatch} locale={locale}/>
      </View>
      {!compact&&<View style={styles.matchSide}>{photo}</View>}
    </View>
  );
}

function ResultsView({guided, locale, results, baseResultCount, allResultsHidden, dispatch, onHide, onRestore, memorySettings,pantryFiltered}: {guided: GuidedSession; locale: Locale; results: GuidedResult[]; baseResultCount: number; allResultsHidden: boolean; dispatch: React.Dispatch<GuidedAction>; onHide: (cocktailId: string) => void; onRestore: () => void; memorySettings?: React.ReactNode;pantryFiltered:boolean}) {
  const [showAll, setShowAll] = useState(false);
  const [replayKey,setReplayKey]=useState(0);
  const viewport = useViewport();
  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const shown = showAll ? results : results.slice(0, 6);
  const layout=resultsLayout(containerWidth??Math.max(1,viewport.width*.86),shown.length);
  const contextActive = Boolean(guided.contextSubmitted?.occasion || guided.contextSubmitted?.season);
  useEffect(() => setShowAll(false), [guided.submitted,guided.mode,pantryFiltered]);
  return (
    <MotionResults replayKey={replayKey} changeKey={shown.map(item=>item.cocktailId).join('|')} style={styles.resultsView} onLayout={event=>{const next=event.nativeEvent.layout.width;if(next>0)setContainerWidth(next);}}>
      <View {...motionData({motionResultsLead: ''})} style={styles.resultsLead}>
        <Text {...motionData({motionPart:'kicker'})} style={styles.resultCaption}>{flowText(locale,shown.length===1?'showingOneMatch':'showingMatches',{count:shown.length})}</Text>
        <PageHeader latinTitle="Your Matches" localTitle={t(locale,'guidedResultsTitle')} locale={locale} compact/>
        <Text {...motionData({motionPart:'detail'})} style={styles.resultsHint}>{pantryFiltered?guidedFlowText(locale,'makeResultHint'):t(locale, 'guidedResultsHint')}</Text>
        <Text style={styles.resultsVersionNote}>{gr(locale, 'resultIntro')}</Text>
        <SelectionSummary inline query={guided.submitted ?? {}} context={guided.contextSubmitted ?? {}} locale={locale} onEditContext={() => dispatch({type: 'edit', step: 0})} />
        {memorySettings}
        <View style={styles.resultControls}>
          <Text accessibilityLiveRegion="polite" style={styles.resultCount}>{contextActive&&!pantryFiltered ? `${contextText(locale, 'baseResultCount')} · ${baseResultCount}. ${contextText(locale, 'contextPriorityNote')}` : `${t(locale, 'results')} · ${results.length}`}</Text>
          <Pressable accessibilityRole="button" onPress={() => dispatch({type: 'edit'})} style={styles.secondaryAction}><Text style={styles.secondaryActionText}>{t(locale, 'guidedEdit')}</Text></Pressable>
        </View>
      </View>
      {results.length ? (
        <>
          <View style={[styles.resultColumns,{rowGap:layout.rowGap}]}>
            {layout.rows.map((row,rowIndex)=><View key={rowIndex} style={[styles.resultRow,{columnGap:layout.gap}]}>{row.map(({index,top})=>{
              const result=shown[index]!;
              return <View key={result.cocktailId} style={{paddingTop:top}}><ResultCard result={result} locale={locale} query={guided.submitted ?? {}} contextActive={contextActive} onHide={() => onHide(result.cocktailId)} cardWidth={layout.cardWidth} hero={layout.hero} mobile={layout.mobile} index={index}/></View>;
            })}</View>)}
          </View>
          {results.length > 6 ? (
            <Pressable accessibilityRole="button" onPress={() => {setReplayKey(value=>value+1);setShowAll(!showAll);}} style={styles.showAll}>
              <Text style={styles.showAllText}>{t(locale, showAll ? 'less' : 'allResults')}</Text>
            </Pressable>
          ) : null}
        </>
      ) : (
        <View {...motionData({revealEmpty:''})} style={styles.empty}>
          <Text style={styles.emptyTitle}>{allResultsHidden ? contextText(locale, 'hiddenAllTitle') : pantryFiltered?guidedFlowText(locale,'noMakeTitle'):t(locale, 'noResults')}</Text>
          <Text style={styles.emptyHint}>{allResultsHidden ? contextText(locale, 'hiddenAllHint') : pantryFiltered?guidedFlowText(locale,'noMakeBody'):t(locale, 'guidedEmptyHint')}</Text>
          {pantryFiltered&&!allResultsHidden?<View testID="guided-gate-actions" style={styles.gateActions}>
            <Pressable accessibilityRole="link" onPress={()=>router.push('/pantry')} style={[styles.primaryAction,styles.gateAction,styles.gatePrimaryAction]}><Text style={styles.primaryActionText}>{guidedFlowText(locale,'openPantry')}</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={()=>dispatch({type:'set-mode',mode:'drink'})} style={[styles.secondaryAction,styles.gateAction]}><Text style={styles.secondaryActionText}>{guidedFlowText(locale,'switchDrink')}</Text></Pressable>
          </View>:null}
          {allResultsHidden ? <Pressable accessibilityRole="button" onPress={()=>{setReplayKey(value=>value+1);onRestore();}} style={styles.secondaryAction}><Text style={styles.secondaryActionText}>{contextText(locale, 'restoreHidden')}</Text></Pressable> : null}
        </View>
      )}
      <View {...motionData({revealActions:''})} style={styles.resultActions}>
        <Pressable accessibilityRole="button" onPress={() => dispatch({type: 'restart'})} style={styles.secondaryAction}><Text style={styles.secondaryActionText}>{t(locale, 'guidedRestart')}</Text></Pressable>
        <Link href="/ingredients" asChild>
          <Pressable accessibilityRole="link" style={styles.secondaryAction}><Text style={styles.secondaryActionText}>{lib(locale, 'library')} ↗</Text></Pressable>
        </Link>
        <Link href="/discover" asChild>
          <Pressable accessibilityRole="link" style={styles.primaryAction}><Text style={styles.primaryActionText}>{t(locale, 'browseMode')}</Text><Text style={styles.primaryArrow}>→</Text></Pressable>
        </Link>
      </View>
    </MotionResults>
  );
}

export default function GuidedScreen() {
  const app = useApp() as GuidedAppState;
  const {run}=useSceneTransition();
  const taste=useTaste();
  const pantry=usePantry();
  const owned=useBottles();
  const [useMemory,setUseMemory]=useState(false);
  const [hiddenResults, setHiddenResults] = useState<string[]>([]);
  const scrollRef = useRef<ScrollView>(null);
  const {locale, guided, dispatchGuided:commitGuided} = app;
  const dispatchGuided=useCallback<React.Dispatch<GuidedAction>>((action)=>{
    const names=['香气','口感','酒感','第一口'];
    let label:string|undefined,direction:1|-1=1;
    switch(action.type){
      case 'next':case 'skip':label=guided.step===3?'遇见':names[guided.step+1];break;
      case 'begin':label='遇见';break;
      case 'back':label=names[Math.max(0,guided.step-1)];direction=-1;break;
      case 'review':label=names[action.step];direction=-1;break;
      case 'edit':label=names[action.step??guided.step];direction=-1;break;
      case 'restart':label='一杯';direction=-1;break;
      case 'set-mode':label=action.mode===null?'一杯':'香气';direction=action.mode===null?-1:1;break;
      case 'allow-pantry-fallback':label='香气';break;
    }
    if(label){
      const inQuestion=guided.phase==='choosing'&&guided.mode!==null;
      const kind=label==='遇见'?'results':inQuestion&&['next','skip','back','review'].includes(action.type)?'step':direction<0?'back':'page';
      if(kind==='results'){
        commitGuided(action);
      }else run(()=>commitGuided(action),{label,direction,kind});
    }else commitGuided(action);
  },[commitGuided,guided.step,guided.phase,guided.mode,run]);
  const previousPhaseRef=useRef(guided.phase);
  const {width} = useViewport();
  const focused = useIsFocused();
  const compact = width<=editorialLayout.phoneMax;
  const gutter=compact?20:width>=editorialLayout.wideMin?64:36;
  const mode=guided.mode===undefined?'drink':guided.mode;
  const ownedPantry=useMemo(()=>mergeOwnedPantry(pantry.pantry,bottles.filter(bottle=>owned.ids.includes(bottle.id))),[pantry.pantry,owned.ids]);
  const access=pantryAccess(pantry,owned,ownedPantry.ingredientIds.length);
  const gate=mode==='make'&&needsPantryPrompt(access,Boolean(guided.pantryFallback));
  const pantryFiltered=mode==='make'&&access==='ready';
  const fallbackActive=mode==='make'&&access==='empty'&&guided.pantryFallback;
  const choosing=guided.phase==='choosing';
  const query=choosing?guided.draft:guided.submitted??emptySubmittedQuery;
  const context=(choosing?guided.contextDraft:guided.contextSubmitted)??emptyContext;
  const contextActive=Boolean(context.occasion||context.season);
  const canRank=mode!==null&&!gate;
  const tasteState=useMemory&&taste.hydrated?taste.savedState:noTasteMemory;
  const tasteRanker=useMemo(()=>canRank?prepareTasteRanking(catalogue,tasteState):undefined,[canRank,tasteState]);
  const rankedResults:GuidedResult[]=useMemo(()=>{
    if(!tasteRanker)return [];
    return pantryFiltered
      ?rankForPantry(catalogue,{...query,locale},tasteState,context,contextEvidence,ownedPantry,tasteRanker)
      :rankForContext(catalogue,{...query,locale},tasteState,context,contextEvidence,undefined,tasteRanker);
  },[locale,query,context,tasteState,tasteRanker,pantryFiltered,ownedPantry]);
  const orderedResults=useMemo(()=>
    pantryFiltered?diversifyPantryResults(catalogue,rankedResults as ReturnType<typeof rankForPantry>,6)
      :contextActive?diversifyContextResults(catalogue,rankedResults,6):rankedResults,
  [rankedResults,contextActive,pantryFiltered]);
  const results=useMemo(()=>orderedResults.filter(result=>!hiddenResults.includes(result.cocktailId)),[orderedResults,hiddenResults]);
  const memorySettings = (
    <>
      <TasteMemorySettings
        taste={taste}
        locale={locale}
        useMemory={useMemory}
        onToggle={() => setUseMemory((value) => !value)}
        compact={guided.phase === 'choosing' && compact}
      />
      <TasteStorageNotice taste={taste} locale={locale} />
    </>
  );

  useEffect(() => {
    scrollRef.current?.scrollTo({y: 0, animated: false});
  }, [guided.step,mode,gate]);

  useEffect(()=>{
    const previous=previousPhaseRef.current;
    previousPhaseRef.current=guided.phase;
    if(previous!==guided.phase&&guided.phase==='choosing')scrollRef.current?.scrollTo({y:0,animated:false});
  },[guided.phase]);

  useEffect(() => {
    if (guided.phase === 'choosing') setHiddenResults([]);
  }, [guided.phase,mode]);

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView {...motionData({nightScroll: ''})} ref={scrollRef} style={stableWebScrollGutter} contentContainerStyle={[styles.page,{paddingHorizontal:gutter}]} keyboardShouldPersistTaps="handled">
        <View style={styles.shell}>
          <MotionTransition changeKey={`${mode}:${gate}:${guided.phase==='choosing'?`choosing:${guided.step}`:'reveal-results'}`} kind="step" disabled={!focused}>
          {mode!==null?<View {...motionData({motionPart:'detail',motionModeBar:''})} style={styles.modeBar}>
            <Text style={styles.modeBarName}>{guidedFlowText(locale,mode)}</Text>
            <Pressable accessibilityRole="button" onPress={()=>dispatchGuided({type:'set-mode',mode:choosing&&mode==='drink'?'make':null})} style={styles.modeChange}>
              <Text style={styles.secondaryActionText}>{choosing&&mode==='drink'?flowText(locale,'makeInstead'):guidedFlowText(locale,'changeMode')}</Text>
            </Pressable>
          </View>:null}
          {fallbackActive?<Text accessibilityLiveRegion="polite" style={styles.fallbackNote}>{guidedFlowText(locale,'fallbackNote')}</Text>:null}
          {mode===null?<ModeChoice locale={locale} dispatch={dispatchGuided} compact={compact}/>:gate?
            <PantryGate locale={locale} access={access} onContinue={()=>dispatchGuided({type:'allow-pantry-fallback'})} onDrink={()=>dispatchGuided({type:'set-mode',mode:'drink'})} onRetry={()=>{void pantry.retry();void (owned.error==='write'?owned.retrySave():owned.load());}}/>:
          (
            <GuidedReveal choosing={choosing} revealing={guided.phase==='revealing'} activeWindow={focused} locale={locale}
              onFinish={()=>dispatchGuided({type:'finish'})}
              onCovered={()=>scrollRef.current?.scrollTo({y:0,animated:false})}
              departure={<ChoosingView guided={guided} dispatch={dispatchGuided} locale={locale} compact={compact}
                memorySettings={memorySettings} match={orderedResults[0]} count={rankedResults.length}/>}>
              <ResultsView guided={guided} locale={locale} results={results} baseResultCount={rankedResults.length}
                allResultsHidden={rankedResults.length>0&&results.length===0} dispatch={dispatchGuided}
                onHide={cocktailId=>setHiddenResults(current=>[...current,cocktailId])} onRestore={()=>setHiddenResults([])}
                memorySettings={memorySettings} pantryFiltered={pantryFiltered}/>
            </GuidedReveal>
          )}
          </MotionTransition>
          {guided.phase === 'revealing' ? <TasteStorageNotice taste={taste} locale={locale} /> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const strengthNotes={none:'strengthNone',low:'strengthLow',medium:'strengthMedium',strong:'strengthStrong'} as const;
const styles = StyleSheet.create({
  entrySpread:{flexDirection:'row',alignItems:'flex-start',gap:44},
  entryPhoto:{width:'43%',alignSelf:'flex-start',marginTop:25},
  matchSide:{width:'43%',alignSelf:'flex-start',position:'sticky',top:12} as never,
  optionDot:{width:13,height:13,borderRadius:7,flexShrink:0},
  selectionSummary:{color:colors.secondary,fontSize:editorialType.control,lineHeight:22},
  pillRow:{flexDirection:'row',gap:8,alignItems:'stretch'},
  pill:{flex:1},
  modeIntro:{flex:1,minWidth:0,width:'100%',maxWidth:1000,alignSelf:'flex-start',paddingTop:70,paddingBottom:40},
  modeIntroCompact:{paddingTop:30},
  resultCaption:{color:colors.muted,fontSize:editorialType.metadata,lineHeight:19},
  modeChoices:{width:'100%',maxWidth:560,marginTop:48,marginBottom:24},
  modeChoicesCompact:{marginTop:40},
  modeChoice:{position:'relative',paddingVertical:20,minHeight:100,borderBottomWidth:1,borderBottomColor:colors.border},
  modeEntryLine:{flexDirection:'row',alignItems:'center',gap:18},
  modeIndex:{color:colors.accent,fontSize:editorialType.control,fontFamily:serif,width:28},
  modeArrow:{color:colors.accent,fontSize:23},
  modeArrowTrack:{width:38,height:38,marginLeft:'auto',borderRadius:19,borderWidth:1,borderColor:colors.border,alignItems:'center',justifyContent:'center'},
  modeRule:{position:'absolute',left:0,right:0,bottom:-1,height:1,backgroundColor:colors.accent,transform:[{scaleX:0}],transformOrigin:'left center'} as never,
  modeHint:{color:colors.muted,fontSize:editorialType.control,lineHeight:19,marginTop:9,marginLeft:46},
  modeName:{fontFamily:serif,fontSize:31,lineHeight:40,color:colors.text},
  modeBar:{flexDirection:'row',alignItems:'center',gap:25,marginTop:4,minHeight:28},
  modeBarName:{color:colors.accent,fontSize:editorialType.metadata},
  modeChange:{minHeight:44,justifyContent:'center',paddingHorizontal:0},
  gateActions:{flexDirection:'row',alignItems:'stretch',maxWidth:660,gap:12,marginTop:12},
  gateAction:{flex:1,minWidth:44,marginLeft:0,paddingVertical:7,paddingHorizontal:12,justifyContent:'center',borderWidth:1,borderColor:colors.controlBorder,borderRadius:radii.pill},
  gatePrimaryAction:{borderColor:colors.accent},
  fallbackNote:{color:colors.accent,fontSize:13,lineHeight:21,paddingVertical:12},
  ownedSummary:{gap:6,paddingVertical:12,borderTopWidth:1,borderTopColor:colors.border,marginTop:14},
  ownedHeading:{color:colors.accent,fontSize:editorialType.control,fontWeight:'700'},
  ownedText:{color:colors.text,fontSize:editorialType.control,lineHeight:21},
  ownedNote:{color:colors.muted,fontSize:editorialType.control,lineHeight:19},
  resultControls: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginTop: 30, paddingBottom:16,borderBottomWidth:1,borderBottomColor:colors.border,width: '100%'},
  resultCount: {color: colors.secondary, fontSize: editorialType.metadata,lineHeight:18},
  memorySettings: {width: '100%', marginTop: 18, paddingVertical:16, gap: 10, borderTopWidth:1,borderTopColor:colors.border},
  memorySettingsCompact: {marginTop: 14, paddingVertical:12, gap: 8},
  memorySettingsHeading: {minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12},
  memorySettingsTitle: {color: colors.text, fontSize: editorialType.control, fontWeight: '800'},
  memorySettingsGlyph: {color: colors.accent, fontFamily: serif, fontSize: 22, lineHeight: 24},
  memoryControls: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10},
  memoryToggle: {minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: colors.controlBorder, borderRadius:radii.pill},
  memoryToggleActive: {borderColor: colors.accent, backgroundColor: colors.accentSoft},
  memoryToggleText: {color: colors.secondary, fontSize: editorialType.control, fontWeight: '700'},
  memoryToggleTextActive: {color: colors.text},
  memoryManage: {minHeight: 44, justifyContent: 'center', paddingHorizontal: 4},
  memoryManageText: {color: colors.accent, fontSize: editorialType.control, fontWeight: '700'},
  memoryHint: {color: colors.secondary, fontSize: 13, lineHeight: 20},
  memoryStatus: {color: colors.muted, fontSize: 12, lineHeight: 18},
  memoryLoading: {alignSelf: 'center', color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 12},
  memoryNotice: {width: '100%', marginTop: 14, padding: 14, gap: 10, borderWidth: 1, borderColor: colors.accent, borderRadius: radii.medium, backgroundColor: colors.panel},
  memoryNoticeText: {color: colors.text, fontSize: 13, lineHeight: 20},
  memoryRetry: {alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1, borderColor: colors.accent, borderRadius: radii.pill},
  memoryRetryText: {color: colors.accent, fontSize: editorialType.control, fontWeight: '800'},
  screen: {flex: 1, backgroundColor: 'transparent'},
  page: {minHeight: '100%', paddingHorizontal: 24, paddingBottom: 56},
  shell: {width: '100%', maxWidth: 1500, alignSelf: 'center'},
  chooseLayout: {flexDirection: 'row', gap: 44, alignItems: 'stretch', paddingTop: 20},
  chooseLayoutShort:{paddingTop:0},
  chooseLayoutCompact: {flexDirection: 'column', gap: 12, paddingTop: 8},
  questionPane: {flex: 1, maxWidth:920,minWidth: 0},
  questionPaneShort:{paddingVertical:0},
  questionPaneCompact: {paddingVertical: 0, paddingBottom: 20},
  stepLine: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12},
  progressLine:{width:'100%',maxWidth:860,flexDirection:'row',alignItems:'flex-start',gap:13},
  progressLineCompact: {flexDirection: 'column', gap: 2},
  stepNumber: {color: colors.accent, fontFamily:Platform.OS==='web'?'Georgia, serif':Platform.OS==='ios'?'Georgia':'serif',fontStyle:'italic',fontSize:27,lineHeight:35},
  stepTotal:{color:colors.muted,fontSize:editorialType.metadata,fontStyle:'normal'},
  progress: {position:'relative',flex:1,width:'100%',flexDirection: 'row', gap: 8},
  progressStep: {flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'flex-start', opacity: 0.7},
  progressStepReached: {opacity: 1},
  progressSegment: {height: 1, width: '100%', backgroundColor: colors.border},
  progressSegmentActive: {backgroundColor: colors.accent},
  progressSegmentCurrent: {height: 1, backgroundColor: colors.accent},
  progressLabelLine: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 5, rowGap: 0, minHeight: 34, paddingTop: 3},
  progressIndex: {color: colors.muted, fontFamily: serif, fontSize: editorialType.control},
  progressLabel: {maxWidth: '100%', flexShrink: 1, color: colors.muted, fontSize: editorialType.control},
  progressTextReached: {color: colors.secondary},
  progressEdit: {color: colors.accent, fontSize: editorialType.control},
  progressCompact: {marginBottom: 0},
  questionTitle: {color: colors.text, fontFamily: serif, fontSize: 56, lineHeight: 70, letterSpacing: -1.8,fontWeight:'400',marginTop:24,marginBottom:11},
  questionTitleShort:{fontSize:45,lineHeight:55,marginTop:14,marginBottom:8},
  questionTitleCompact: {fontSize: 38, lineHeight: 46, letterSpacing: -1.2,marginTop:16,marginBottom:8},
  questionHint: {fontFamily: typography.body, color: colors.muted, fontSize: editorialType.metadata, lineHeight: 20, maxWidth: 710},
  questionHintShort:{fontSize:editorialType.metadata,lineHeight:18},
  questionHintCompact:{fontSize:editorialType.metadata,lineHeight:20},
  selectionHint: {fontFamily: typography.body, color: colors.muted, fontSize: editorialType.metadata, lineHeight: 20,marginBottom:23},
  selectionHintShort:{fontSize:editorialType.metadata,lineHeight:18,marginBottom:12},
  options: {width:'100%',maxWidth:820,flexDirection: 'row', flexWrap: 'wrap', columnGap:'4%',rowGap:0,minHeight:276,alignContent:'flex-start'},
  optionsShort:{minHeight:228},
  optionsCompact: {minHeight:0,columnGap:'4%'},
  option: {position:'relative',width: '48%', minHeight: 92, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14,paddingLeft:0,paddingRight:10,borderBottomWidth: 1, borderBottomColor: colors.border},
  optionShort:{minHeight:76,paddingVertical:10},
  optionCompact: {minHeight: 61, gap: 7, paddingVertical: 9, paddingHorizontal: 0},
  optionSelected: {backgroundColor: 'transparent',borderBottomColor:colors.accent},
  optionAccentRule:{position:'absolute',left:-11,top:29,width:2,height:24,backgroundColor:colors.accent},
  optionAccentRuleCompact:{left:-7,top:24,height:22},
  optionSelectedRule: {position:'absolute',bottom:-1,left:0,right:0,height:2,backgroundColor:colors.accent},
  optionIndicator: {width: 25, height: 25,flexShrink:0, borderRadius: 13, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center'},
  optionIndicatorCompact:{width:20,height:20,borderRadius:10},
  optionIndicatorSelected: {borderColor: colors.accent,backgroundColor:colors.accent},
  optionCheck: {color: colors.accent, fontSize: editorialType.control, fontWeight: '600'},
  optionCheckSelected:{color:colors.onAccent},
  optionCopy: {flex: 1},
  optionTitleLine: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 7, rowGap: 2},
  optionLabel: {color: colors.text,fontFamily:serif, fontSize: 29,lineHeight:38,fontWeight:'400',flexShrink: 1, maxWidth: '100%'},
  optionLabelSmall:{fontSize:25,lineHeight:33},
  optionLabelSelected: {color: colors.text},
  selectedBadge: {display:'none'},
  optionNote: {color: colors.muted, fontSize: editorialType.control, lineHeight: 17, marginTop: 5},
  optionNoteSmall:{fontSize:editorialType.control,lineHeight:16,marginTop:3},
  optionNoteSelected: {color: colors.secondary},
  selectionFeedback: {position:'absolute',width:1,height:1,overflow:'hidden',opacity:0},
  exclusions: {marginTop: 26, paddingTop: 20, borderTopWidth: 1, borderTopColor: colors.border},
  exclusionsCompact: {marginTop: 17, paddingTop: 14},
  exclusionHeading: {minHeight: 44, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12},
  exclusionTitle: {color: colors.text, fontSize: editorialType.control, fontWeight: '700'},
  optional: {color: colors.muted, fontSize: editorialType.control},
  exclusionChips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12},
  exclusionChip: {minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 13, borderBottomWidth:1,borderBottomColor:colors.border},
  exclusionChipActive: {backgroundColor:colors.accentSoft,borderBottomColor:colors.accent},
  exclusionChipText: {color: colors.secondary, fontSize: editorialType.control, fontWeight: '600'},
  exclusionChipTextActive: {color: colors.accent},
  summary: {width: '100%', marginTop: 20, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14,minHeight:74},
  summaryCompact: {marginTop: 14, paddingTop: 0},
  summaryInline:{maxWidth:820,flexWrap:'wrap',flexDirection:'row',alignItems:'flex-start',gap:18,marginTop:14,minHeight:36,borderTopWidth:0,paddingTop:0},
  summaryGroupsInline:{flex:1,minWidth:0,paddingTop:0,columnGap:13,rowGap:4},
  summaryLabel: {maxWidth:'100%',flexShrink:1,color: colors.muted, fontSize: editorialType.metadata,textTransform: 'uppercase', letterSpacing: 1.8},
  summaryGroups: {flexDirection: 'row', flexWrap: 'wrap', columnGap:22,rowGap:12,paddingTop: 11},
  summaryGroup: {maxWidth:'100%',minWidth: 0,paddingRight:18,borderRightWidth:1,borderRightColor:colors.border},
  summaryGroupName: {color: colors.muted, fontSize: editorialType.metadata,letterSpacing: 1, textTransform: 'uppercase'},
  summaryItems: {flexDirection: 'row', flexWrap: 'wrap',gap:6,paddingTop:5},
  summaryItem: {color: colors.accent, fontSize: editorialType.metadata,lineHeight:20},
  summaryEdit: {minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 2, marginTop: 3},
  summaryEditText: {color: colors.accent, fontSize: editorialType.control, lineHeight: 18, fontWeight: '700', textDecorationLine: 'underline'},
  summaryOpen: {color: colors.secondary, fontSize: 13, paddingVertical: 7},
  stepActions: {width:'100%',maxWidth:820,gap: 12, marginTop: 18,paddingTop:21,borderTopWidth:1,borderTopColor:colors.border},
  stepActionsShort:{marginTop:8,paddingTop:14},
  stepActionsCompact: {flexWrap: 'wrap',gap:14,marginTop:12,paddingTop:14},
  fixedActions: {paddingHorizontal: 24, paddingTop: 0, paddingBottom: 16, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.panel},
  secondaryAction: {minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12,borderBottomWidth:1,borderBottomColor:colors.controlBorder},
  secondaryActionCompact: {minWidth:44,paddingHorizontal:0},
  secondaryActionText: {textAlign:'center',color: colors.secondary, fontSize: editorialType.control, fontWeight: '700'},
  skipAction: {minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10},
  skipActionCompact: {paddingHorizontal:0},
  skipActionText: {color: colors.accent, fontSize: editorialType.control, fontWeight: '700'},
  primaryAction: {minWidth: 180, minHeight: 48,marginLeft:'auto', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingHorizontal: 20,borderRadius:radii.pill,maxWidth:'100%', backgroundColor: colors.accent},
  primaryActionCompact: {minWidth:128,minHeight:48,paddingHorizontal:16,gap:14},
  primaryActionText: {flexShrink:1,textAlign:'center',color: colors.onAccent, fontSize: editorialType.control, fontWeight: '800'},
  primaryArrow: {color: colors.onAccent, fontSize: 19},
  pressed: {opacity: 0.72},
  resultsView: {width:'100%',maxWidth:1260,alignSelf:'center',paddingTop:35},
  resultsLead: {width:'100%',marginBottom:22},
  resultsHint: {fontFamily: typography.body, color: colors.muted, fontSize: editorialType.metadata, lineHeight: 20},
  resultsVersionNote: {color: colors.muted, fontSize: editorialType.metadata, lineHeight: 18, marginTop: 7},
  resultColumns: {width:'100%'},
  resultRow:{width:'100%',flexDirection:'row',justifyContent:'center',alignItems:'flex-start'},
  resultColumnsCompact: {gap: 12},
  resultWrap: {minWidth: 0, flexGrow: 0, flexShrink: 0},
  resultCard: {borderBottomWidth:1,borderBottomColor:colors.border},
  resultCopy: {minWidth:0,paddingTop:15,paddingBottom:22},
  resultCardHero:{flexDirection:'row',alignItems:'center',gap:42,paddingBottom:24},
  resultPhoto:{position:'relative'},
  resultPhotoHero:{width:'48%',flexShrink:0},
  resultCopyHero:{flex:1,paddingTop:0,paddingBottom:0},
  resultNumber:{position:'absolute',top:10,left:15,color:colors.text,backgroundColor:colors.panel,paddingHorizontal:6,fontFamily:typography.latinDisplay,fontStyle:'italic',fontSize:17,lineHeight:24},
  resultMeta: {color: colors.muted, fontSize: editorialType.control, lineHeight:16,letterSpacing:1},
  resultName: {color: colors.text, fontFamily: serif, fontSize: 27, lineHeight: 36, marginTop: 5,fontWeight:'400'},
  resultNameMobile:{fontSize:21,lineHeight:28},
  resultNameHero:{fontSize:48,lineHeight:59,marginTop:10,marginBottom:6},
  resultDescription: {color: colors.secondary, fontSize: editorialType.control, lineHeight: 20, marginTop: 7},
  matchPanel: {marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border},
  matchTitle: {color: colors.accent, fontSize: editorialType.control, fontWeight: '800', letterSpacing: 0.7, textTransform: 'uppercase'},
  matchChips: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8},
  matchChip: {color: colors.accent, fontSize: editorialType.control, lineHeight: 17, paddingVertical: 4, paddingRight:8},
  matchOpen: {color: colors.secondary, fontSize: editorialType.control, lineHeight: 18, marginTop: 7},
  avoidedText: {color: colors.muted, fontSize: editorialType.control, lineHeight: 17, marginTop: 8},
  resultLink: {color: colors.accent, fontSize: editorialType.control, fontWeight: '700', marginTop: 15},
  resultCredit: {color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 6, marginHorizontal: 4},
  resultCredits: {minHeight: 38, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5, paddingHorizontal: 4},
  resultCreditDivider: {color: colors.muted, fontSize: 12},
  recipeSource: {alignSelf: 'flex-start', minHeight: 34, justifyContent: 'center', paddingHorizontal: 4},
  hideResult: {alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 4, marginTop: 2},
  hideResultText: {color: colors.secondary, fontSize: editorialType.control, lineHeight: 18, textDecorationLine: 'underline'},
  showAll: {alignSelf: 'center', minHeight: 48, justifyContent: 'center', paddingHorizontal: 22, marginTop: 28, borderBottomWidth: 1, borderBottomColor: colors.border},
  showAllText: {color: colors.text, fontSize: editorialType.control, fontWeight: '700'},
  empty: {minHeight: 270, alignItems: 'center', justifyContent: 'center', padding: 30, borderWidth: 1, borderColor: colors.border, borderRadius: radii.large},
  emptyTitle: {color: colors.text, fontFamily: serif, fontSize: 28, textAlign: 'center'},
  emptyHint: {color: colors.secondary, fontSize: editorialType.control, lineHeight: 21, textAlign: 'center', maxWidth: 440, marginVertical: 12},
  resultActions: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 34},
});
