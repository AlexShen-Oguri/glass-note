import {MotionDisclosure} from '../motion/Disclosure';
import {useSceneTransition} from '../motion/SceneTransition';
import {motionData} from '../motion/attributes';
import React, {useEffect, useMemo, useState} from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {Link, router} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';

import {catalogue} from '../../content/catalogue';
import {materialDisplayName,sourceMaterialName} from '../ingredients/materialDisplay';
import {materialText} from '../../i18n/materials';
import type {Locale, MeasureUnit, RecipeVersion} from '../../domain/contracts';
import {recipeVersionBelongsTo} from '../../domain/recipe-version';
import {recipeReturnPath, type RecipeNavigationSource} from '../../domain/discovery/navigation-state';
import {formatAmount, matchVersion} from '../../domain/search';
import type {UiKey} from '../../i18n/keys';
import {t} from '../../i18n/ui';
import {recipeCategoryText} from '../../i18n/recipe-categories';
import {media} from '../../media';
import {useApp} from '../../platform/AppProvider';
import {tm} from '../../i18n/taste';
import {makingText} from '../../i18n/making';
import {recipeActionsText} from '../../i18n/recipe-actions';
import {colors, editorialPill, editorialTextAction, editorialType, radii, typography} from '../../theme/tokens';
import {isAiMedia, PhotoFrame, serif, useViewport} from '../discovery/components';
import {FavoriteButton} from '../favorites/FavoriteButton';
import {AddToListButton} from '../favorites/AddToListButton';
import {ListBrowseAddButton, ListBrowseSelection} from '../favorites/ListBrowseSelection';
import {BrandMark} from '../brand/BrandIdentity';
import {PreparationPanel} from './PreparationPanel';
import {RecipeLabAction} from '../workspace/RecipeLabAction';
import {MyRecipeAction} from './MyRecipeAction';
import {RecipeShoppingAction} from './RecipeShoppingAction';
import {Heading} from '../navigation/Heading';
import {recipeSnapshot} from '../../domain/making';
import {RecipeExperience} from '../taste/RecipeExperience';
import {RoundPrimaryButton} from '../workspace/controls';
import {RecipeAbv, recipeReferenceStrength} from '../making/RecipeAbv';
import {drinkStrengthText} from '../../i18n/drink-strength';

function localize<T extends Record<Locale, string>>(value: T, locale: Locale) {
  return value[locale] || value.en;
}

function goBack(from: RecipeNavigationSource, listId?: string) {
  if (router.canGoBack()) router.back();
  else router.replace((listId ? {pathname: '/discover', params: {listId}} : recipeReturnPath(from)) as never);
}

function unitLabel(locale: Locale, unit: MeasureUnit) {
  return t(locale, `unit_${unit}` as UiKey);
}

function DetailSection({title, aside, children}: {title: string; aside?: React.ReactNode; children: React.ReactNode}) {
  return (
    <View {...motionData({motionPart:'menu'})} style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Heading level={2} style={styles.sectionTitle}>{title}</Heading>
        {aside}
      </View>
      {children}
    </View>
  );
}

function VersionPicker({versions, selectedId, locale, onSelect, sourceUrl}: {versions: RecipeVersion[]; selectedId: string; locale: Locale; onSelect: (id: string) => void; sourceUrl?: string}) {
  return (
    <View style={styles.versionBlock} testID="recipe-version-row">
      <Text testID="editorial-data-label" style={styles.sectionEyebrow}>{t(locale, 'version')} <Text aria-hidden style={styles.noteNumber}>¹</Text></Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.versionScroll} contentContainerStyle={styles.versionList}>
        {versions.map((version) => (
          <Pressable key={version.id} accessibilityRole="button" accessibilityState={{selected: version.id === selectedId}} aria-pressed={version.id === selectedId}
            onPress={() => onSelect(version.id)} style={[styles.versionChoice, version.id === selectedId && styles.versionChoiceSelected]}>
            <Text style={[styles.versionChoiceText, version.id === selectedId && styles.versionChoiceTextSelected]}>{localize(version.label, locale)}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {sourceUrl ? <Pressable accessibilityRole="link" accessibilityLabel={t(locale,'sourceLink')} onPress={() => void Linking.openURL(sourceUrl)} style={styles.sourceIdentityLink}>
        <Text style={styles.sourceIdentityLinkText}>{t(locale,'sourceLink')} ↗</Text>
      </Pressable> : null}
    </View>
  );
}

function RecipeActions({version, locale, stacked, textActions, children}: React.PropsWithChildren<{version: RecipeVersion; locale: Locale; stacked: boolean; textActions: React.ReactNode}>) {
  const [open, setOpen] = useState(false);
  const label = recipeActionsText(locale, open ? 'hideMoreActions' : 'moreActions');
  const grid = [styles.actionGrid, stacked && styles.actionGridStacked];
  return (
    <View style={styles.actionSection}>
      <View testID="recipe-action-grid" style={grid}>
        {children}
      </View>
      <View testID="recipe-text-actions" style={styles.textActions}>
        {textActions}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{expanded: open}}
          aria-expanded={open}
          accessibilityLabel={label}
          onPress={() => setOpen((value) => !value)}
          style={({pressed}) => [editorialTextAction.button, pressed && styles.pressed]}
        >
          <Text style={editorialTextAction.label}>{recipeActionsText(locale,'more')} {open ? '−' : '+'}</Text>
        </Pressable>
      </View>
      {open ? (
        <MotionDisclosure testID="recipe-extra-actions" style={[grid, styles.moreActionsBody]}>
          <AddToListButton key={version.id} versionId={version.id} locale={locale} pill />
          <MyRecipeAction versionId={version.id} locale={locale} />
          <RecipeLabAction version={version} locale={locale} />
        </MotionDisclosure>
      ) : null}
    </View>
  );
}

export default function RecipeScreen({cocktailId, versionId, from = 'discover', listId, fromCover}: {cocktailId: string; versionId?: string; from?: RecipeNavigationSource; listId?: string; fromCover?: boolean}) {
  const {locale, unit, setUnit, query, guided} = useApp();
  const {run}=useSceneTransition();
  const {width} = useViewport();
  const photoReturn = (from === 'welcome' && !fromCover) || from === 'discover' || from === 'find' || from === 'customize';
  const cocktail = catalogue.cocktails.find((item) => item.id === cocktailId);
  const versions = useMemo(
    () => cocktail ? catalogue.versions.filter(version => recipeVersionBelongsTo(version, cocktail)) : [],
    [cocktail],
  );
  const requestedVersion = versions.find((version) => version.id === versionId);
  const fallbackVersion = versions.find((version) => version.id === cocktail?.defaultVersionId) ?? versions[0];
  const [showOriginal, setShowOriginal] = useState(false);
  const version = requestedVersion ?? fallbackVersion;

  useEffect(() => {
    setShowOriginal(false);
  }, [cocktailId, fallbackVersion?.id, requestedVersion?.id, versionId]);

  if (!cocktail || !version) {
    return (
      <SafeAreaView style={styles.screen} edges={[]}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundTitle}>{t(locale, 'noResults')}</Text>
          <Pressable accessibilityRole="button" onPress={() => run(()=>goBack(from, listId),{label:from==='welcome'?'此刻':from==='customize'?'遇见':'酒单',direction:-1})} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>{t(locale, 'back')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const source = catalogue.sources.find((item) => item.id === version.sourceId);
  const asset = media[cocktail.id];
  const aiAsset = isAiMedia(asset);
  const sourceQuery = from === 'customize' ? guided.submitted ?? {} : from === 'discover' || from === 'find' ? query : {};
  const matching = matchVersion(catalogue, version, {...sourceQuery, locale});
  const compact = width <= 760;
  const gutter = compact ? 20 : width >= 1200 ? 64 : 36;
  const titleSize = compact ? Math.min(64,width*.14) : Math.min(112,width*.077);
  const makingHref = {pathname:'/make' as const, params:{version:version.id}};
  const snapshot = recipeSnapshot(catalogue, version.id);
  const referenceStrength = snapshot && recipeReferenceStrength(snapshot);
  const instructions = showOriginal && version.originalSteps ? version.originalSteps : version.steps[locale] || version.steps.en;
  const hasOriginal = Boolean(version.originalSteps?.length);

  return (
    <SafeAreaView style={styles.screen} edges={[]}>
      <ScrollView contentContainerStyle={[styles.page, {paddingHorizontal: gutter}]}>
        <View style={styles.shell}>
          <View {...motionData({sceneContent:''})} style={!compact&&styles.spread}>
          <View style={styles.intro}>
          <View style={styles.backline}>
          <Pressable {...(photoReturn ? motionData({motionPhotoReturn: ''}) : {})} accessibilityRole="button" accessibilityLabel={t(locale, 'back')} onPress={() => run(()=>goBack(from, listId),{label:from==='welcome'?'此刻':from==='customize'?'遇见':from==='pantry'?'酒柜':'酒单',direction:-1,history:router.canGoBack(),kind:photoReturn?'photo':'page'})} style={({pressed}) => [styles.backButton, pressed && styles.pressed]}>
            <Text style={styles.backArrow}>←</Text>
            <Text style={styles.backText}>{t(locale, 'back')}</Text>
          </Pressable>
          <Text style={styles.category}>{version.origin ? recipeCategoryText(locale, version.origin.kind) : t(locale, cocktail.category as UiKey)}</Text>
          </View>

          <View {...motionData({motionPart: 'title'})} style={styles.titleBlock}>
            {listId ? <ListBrowseSelection listId={listId} locale={locale} /> : null}
            <Heading level={1} style={[styles.title, {fontSize: titleSize, lineHeight: titleSize * (compact ? 1.1 : 1.13), letterSpacing: -titleSize * .03}, locale === 'zh' && styles.titleChinese, compact && styles.titleCompact]}>{localize(cocktail.name, locale)}</Heading>
            <View {...motionData({motionPart:'detail'})} style={styles.titleSubline}>
              <Text style={styles.recipeLatin}>{cocktail.originalName ?? cocktail.name.en}</Text>
            </View>
          </View>

          <Text {...motionData({motionPart:'detail'})} style={[styles.description, compact&&styles.descriptionCompact]}>
            {localize(cocktail.description,locale)}
          </Text>
          <View style={styles.facts}>
            {([
              [t(locale,'glass'),localize(version.glass,locale)],
              [t(locale,'garnish'),localize(version.garnish,locale)],
              [t(locale,'servings'),String(version.servings)],
            ] as const).map(([label,value]) => <View key={label} style={styles.fact}>
              <Text testID="editorial-data-label" style={styles.serveLabel}>{label}</Text>
              <Text style={styles.serveValue}>{value}</Text>
            </View>)}
            {referenceStrength && <View style={[styles.fact,styles.strengthFact]}>
              <Text testID="editorial-data-label" style={[styles.serveLabel,styles.strengthLabel]}>{drinkStrengthText(locale,'abv')} <Text aria-hidden style={styles.noteNumber}>³</Text></Text>
              <Text style={[styles.serveValue,styles.strengthValue]}>{referenceStrength}</Text>
            </View>}
          </View>
          </View>

          <View style={[styles.photoColumn,compact&&styles.photoColumnCompact]}>
            <View style={!compact&&styles.stickyPhoto}>
              <View style={styles.photoPlate}>
                <View nativeID="recipe-photo" {...motionData({motionPhoto:cocktail.id, motionPhotoTarget:'', ...(fromCover?{motionPhotoStandalone:''}:{})})} style={styles.recipePhoto}>
                  <PhotoFrame asset={asset} locale={locale} ratio={compact ? 1 : 4 / 5} borderRadius={0} />
                </View>
                <View style={styles.photoAction}>
                  <RoundPrimaryButton href={makingHref} label={makingText(locale,'startMaking')} compact={compact} testID="recipe-round-action"/>
                </View>
              </View>
              <View style={styles.photoCaption}>
                <Text style={styles.photoCaptionText}>{aiAsset ? t(locale,'aiImage') : t(locale,asset?.kind === 'drink-illustration' ? 'photoIllustration' : 'photograph')} · {asset?.author ?? 'Glass Notes'}</Text>
              </View>
            </View>
          </View>

          <View nativeID="recipe-details" style={styles.recipeText}>
            <View {...motionData({motionPart:'menu'})}>
              <VersionPicker versions={versions} selectedId={version.id} locale={locale} sourceUrl={source?.url} onSelect={(id) => {
                setShowOriginal(false);
                router.setParams({version: id});
              }} />
              {!matching ? (
                <View style={styles.mismatch}>
                  <Text style={styles.mismatchGlyph}>!</Text>
                  <Text style={styles.mismatchText}>{t(locale, 'versionMismatch')}</Text>
                </View>
              ) : null}
              <View testID="recipe-primary-actions" style={styles.primaryActions}>
                {listId ? <ListBrowseAddButton key={`list-add-${version.id}`} listId={listId} versionId={version.id} locale={locale} pill /> : null}
                <RecipeActions key={version.id} version={version} locale={locale} stacked={width < 360} textActions={<>
                  <FavoriteButton versionId={version.id} locale={locale} text />
                  <RecipeExperience recipe={snapshot!} locale={locale} text />
                </>}>
                  <Link href={makingHref} asChild>
                    <Pressable accessibilityRole="link" style={styles.primaryButton}>
                      <Text style={styles.primaryButtonText}>{makingText(locale, 'startMaking')} →</Text>
                    </Pressable>
                  </Link>
                  <Link href={{pathname: '/order', params: {version: version.id}} as never} asChild>
                    <Pressable accessibilityRole="link" style={editorialPill.button}>
                      <Text style={editorialPill.label}>{tm(locale, 'orderCard')} ↗</Text>
                    </Pressable>
                  </Link>
                  <View style={styles.fullAction}><RecipeShoppingAction versionId={version.id} locale={locale} /></View>
                </RecipeActions>
              </View>
            </View>
          <View {...motionData({motionPart:'recipe-sections'})} style={styles.recipeGrid}>
            <DetailSection title={t(locale, 'ingredients')} aside={<View style={styles.unitGroup} accessibilityLabel={t(locale,'units')}>
              {(['ml','oz'] as const).map(value => <Pressable key={value} accessibilityRole="button" aria-pressed={value===unit}
                onPress={()=>setUnit(value)} style={[styles.unitButton,value===unit&&styles.unitSelected]}>
                <Text style={[styles.unitText,value===unit&&styles.unitTextSelected]}>{value==='ml'?'ml':'fl oz'}</Text>
              </Pressable>)}
            </View>}>
              <View style={styles.ingredientsList}>
                {version.ingredients.map((recipeIngredient, index) => {
                  const ingredient = catalogue.ingredients.find((item) => item.id === recipeIngredient.ingredientId);
                  const materialName=materialDisplayName(recipeIngredient.ingredientId,locale),sourceName=sourceMaterialName(version,index,locale);
                  const brand = recipeIngredient.brandId ? catalogue.brands.find((item) => item.id === recipeIngredient.brandId) : undefined;
                  const displayed = formatAmount(recipeIngredient.amount, recipeIngredient.unit, unit);
                  const amount = displayed.amount
                    ? `${displayed.amount} ${unitLabel(locale, displayed.unit)}`
                    : unitLabel(locale, displayed.unit);
                  return (
                    <View key={`${recipeIngredient.ingredientId}-${index}`} style={styles.ingredientRow}>
                      <Text style={styles.amount}>{amount}</Text>
                      <View style={styles.ingredientCopy}>
                        <Link href={{pathname: '/ingredients/[id]', params: {id: recipeIngredient.ingredientId}} as never} asChild>
                          <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.ingredientLink])}>
                            <Text style={styles.ingredientName}>{ingredient ? materialName : recipeIngredient.ingredientId} ↗</Text>
                          </Pressable>
                        </Link>
                        {brand ? <Text style={styles.ingredientBrand}>{t(locale, 'brand')}: {brand.name}</Text> : null}
                        {sourceName!==materialName?<Text style={styles.ingredientNote}>{materialText(locale,'source')}: {sourceName}</Text>:null}
                        {recipeIngredient.note ? <Text style={styles.ingredientNote}>{localize(recipeIngredient.note, locale)}</Text> : null}
                        {recipeIngredient.optional ? <Text style={styles.optional}>{t(locale, 'optional')}</Text> : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </DetailSection>

            <DetailSection title={t(locale, 'method')}>
              <View style={styles.methodHeadingRow}>
                <Text style={styles.methodMode}>{showOriginal ? t(locale, 'originalParaphrase') : t(locale, 'translated')}</Text>
                {hasOriginal ? (
                  <Pressable accessibilityRole="button" accessibilityState={{selected: showOriginal}} accessibilityLabel={t(locale, showOriginal ? 'translated' : 'original')} onPress={() => setShowOriginal(!showOriginal)} style={styles.originalButton}>
                    <Text style={styles.originalButtonText}>{t(locale, showOriginal ? 'translated' : 'original')}</Text>
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.steps}>
                {instructions.map((instruction, index) => (
                  <View key={index} style={styles.step}>
                    <View style={styles.stepNumber}><Text style={styles.stepNumberText}>{String(index + 1)}</Text></View>
                    <Text style={styles.stepText}>{instruction}</Text>
                  </View>
                ))}
              </View>
            </DetailSection>
          </View>


          <View style={styles.profilePanel}>
            <Heading level={2} style={styles.profileTitle}><Text aria-hidden style={styles.noteNumber}>² </Text>{t(locale, 'profile')}</Heading>
            <Text style={styles.profileText}>{localize(version.profileNote, locale)}</Text>
            <View style={styles.profileValues}>
              {version.flavours.length > 0 && <Text style={styles.profileValue}>{t(locale,'flavours')}{'\u2003'}{version.flavours.map(flavour => t(locale,`flavour.${flavour}` as UiKey)).join(' · ')}</Text>}
              {version.tastes.length > 0 && <Text style={styles.profileValue}>{t(locale,'tastes')}{'\u2003'}{version.tastes.map(taste => t(locale,`taste.${taste}` as UiKey)).join(' · ')}</Text>}
              {version.strength && <Text style={styles.profileValue}>{t(locale,'strength')}{'\u2003'}{t(locale,`strength.${version.strength}` as UiKey)}</Text>}
            </View>
          </View>

          <PreparationPanel key={version.id} versionId={version.id} locale={locale} showSources/>
          {snapshot?<View style={styles.noteBlock}><RecipeAbv recipe={snapshot} locale={locale} showSources editorial/></View>:null}
          <View style={styles.sourcePanel} testID="recipe-footnotes">
            <View style={styles.sourceCopy}>
              <Text style={styles.sectionEyebrow}><Text aria-hidden style={styles.noteNumber}>¹ </Text>{recipeActionsText(locale, 'exactSource')}</Text>
              <Text style={styles.sourceTitle}>{[source?.title ?? t(locale,'unknown'), localize(version.label,locale), source?.author, source?.book].filter(Boolean).join(' · ')}</Text>
              {source?.checkedAt && <Text style={styles.sourceMeta}>{drinkStrengthText(locale,'checked',{date:source.checkedAt})}</Text>}
              {source?.url && <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(source.url)} style={styles.sourceIdentityLink}>
                <Text style={styles.sourceIdentityLinkText}>{t(locale,'sourceLink')} ↗</Text>
              </Pressable>}
              <Text style={styles.sourceMeta}><Text aria-hidden style={styles.noteNumber}>² </Text>{t(locale,'editorial')}</Text>
              <Text style={styles.sourceMeta}><Text aria-hidden style={styles.noteNumber}>³ </Text>{t(locale,'strengthNote')}</Text>
              {asset ? (
                <View style={styles.photoSourceBlock}>
                  <Text style={styles.photoSourceLabel}>{t(locale, aiAsset ? 'aiImage' as UiKey : 'photograph')}</Text>
                  {aiAsset ? (
                    <>
                      <Text style={styles.sourceMeta}>{t(locale, 'imageInfo' as UiKey)}</Text>
                      {asset.referenceUrl ? (
                        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(asset.referenceUrl!)} style={styles.referenceLink}>
                          <Text style={styles.creditText}>{t(locale, 'referenceImage' as UiKey)} ↗</Text>
                        </Pressable>
                      ) : null}
                    </>
                  ) : (
                    <View style={styles.creditLine}>
                      <Text style={styles.creditLabel}>{t(locale, 'credits')}:</Text>
                      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(asset.sourceUrl)} style={styles.creditLink}>
                        <Text style={styles.creditText}>{asset.author} ↗</Text>
                      </Pressable>
                      {asset.license && asset.licenseUrl ? (
                        <>
                          <Text style={styles.creditDivider}>·</Text>
                          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(asset.licenseUrl!)} style={styles.creditLink}>
                            <Text style={styles.creditText}>{asset.license} ↗</Text>
                          </Pressable>
                        </>
                      ) : null}
                    </View>
                  )}
                </View>
              ) : null}
              {version.bar ? (
                <View style={styles.barBlock}>
                  <Text style={styles.barLabel}>{t(locale, 'bar')}</Text>
                  {version.bar.url ? <Pressable accessibilityRole="link" onPress={() => Linking.openURL(version.bar!.url!)} style={styles.creditLink}>
                    <Text style={styles.creditText}>{version.bar.name} ↗</Text>
                  </Pressable> : <Text style={styles.barName}>{version.bar.name}</Text>}
                  <Text style={styles.sourceMeta}>{version.bar.address}</Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.endMark}><View style={styles.endRule} /><View style={styles.endLogo}><BrandMark size={20} decorative /></View><View style={styles.endRule} /></View>
          </View>
        </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: 'transparent'},
  page: {minHeight: '100%', paddingBottom: 80},
  shell: {width: '100%', maxWidth: 1600, alignSelf: 'center'},
  backline: {flexDirection:'row',alignItems:'center',gap:14,marginTop:5,marginBottom:16},
  backButton: {minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7},
  backArrow: {color: colors.secondary, fontSize: editorialType.control},
  backText: {color: colors.secondary, fontSize: editorialType.control},
  spread: {display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,47%)',columnGap:46,alignItems:'start'} as never,
  intro: {minWidth:0},
  recipeText: {minWidth:0},
  photoColumn: {minWidth:0,gridColumn:2,gridRow:'1 / span 2',height:'100%'} as never,
  photoColumnCompact: {height:'auto',marginTop:20,marginBottom:16},
  stickyPhoto: {position:'sticky',top:18} as never,
  photoPlate: {position:'relative'},
  photoAction: {position:'absolute',bottom:15,right:15},
  titleBlock: {marginTop: 0},
  titleSubline: {paddingBottom:10,flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:12},
  recipeLatin: {color:colors.secondary,fontFamily:typography.latinDisplay,fontStyle:'italic',fontSize:30,lineHeight:37},
  recipePhoto: {width:'100%',overflow:'hidden'},
  photoCaption: {paddingTop:10},
  photoCaptionText: {color:colors.secondary,fontSize:editorialType.metadata,lineHeight:18},
  descriptionCompact: {fontSize:18,lineHeight:28},
  facts: {flexDirection:'row',flexWrap:'wrap',alignItems:'stretch',borderTopWidth:1,borderBottomWidth:1,
    borderColor:colors.border,marginTop:16,marginBottom:0},
  fact: {flex:1,minWidth:82,paddingVertical:12,paddingRight:10},
  unitGroup: {flexDirection:'row',gap:2},
  unitButton: {width:52,minHeight:44,alignItems:'center',justifyContent:'center',borderBottomWidth:2,borderBottomColor:'transparent'},
  unitSelected: {borderBottomColor:colors.accent},
  unitText: {fontFamily:typography.label,fontSize:editorialType.control,color:colors.secondary},
  unitTextSelected: {color:colors.accent},
  noteNumber: {color:colors.accent,fontFamily:typography.latinDisplay,fontSize:19},
  noteBlock: {borderTopWidth:1,borderColor:colors.border,marginTop:14,paddingTop:8},
  creditLine: {minHeight: 40, paddingHorizontal: 5, paddingTop: 9, flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'wrap', gap: 6},
  creditLabel: {color: colors.muted, fontSize: editorialType.metadata, lineHeight: 20},
  creditLink: {minHeight: 44, justifyContent: 'flex-start'},
  creditText: {color: colors.accent, fontSize: editorialType.control, lineHeight: 20},
  creditDivider: {color: colors.muted, fontSize: editorialType.metadata, lineHeight: 20},
  referenceLink: {minHeight: 44, justifyContent: 'center', marginTop: 4},
  category: {color: colors.secondary, fontSize: editorialType.metadata},
  title: {color:colors.accent,fontFamily:typography.latinDisplay,fontWeight:'400',marginTop:4},
  titleChinese: {fontFamily: typography.chineseDisplay, color: colors.accent, fontStyle: 'italic', fontWeight: '900'},
  titleCompact: {marginTop:5,marginBottom:8},
  description: {fontFamily: typography.body, color: colors.text, fontSize: 24, lineHeight: 38.4, fontWeight: '400', maxWidth: 490},
  versionBlock: {flexDirection:'row',alignItems:'center',gap:8,paddingVertical:8},
  versionScroll: {flex:1,minWidth:68},
  versionList: {gap: 8, paddingHorizontal: 4},
  versionChoice: {minHeight:44,minWidth:44,borderRadius:radii.pill,borderWidth:1,borderColor:colors.controlBorder,paddingHorizontal:14,justifyContent:'center'},
  versionChoiceSelected: {borderColor:colors.accent,backgroundColor:colors.accent},
  versionChoiceText: {color:colors.secondary,fontSize:editorialType.control,lineHeight:18},
  versionChoiceTextSelected: {color:colors.onAccent},
  sourceIdentityLink: {minHeight:44,minWidth:44,alignSelf:'flex-start',justifyContent:'center',maxWidth:'35%'},
  sourceIdentityLinkText: {color: colors.accent, fontSize: editorialType.control},
  primaryActions: {marginTop: 8, marginBottom: 20, gap: 14},
  actionSection: {gap: 10},
  actionGrid: {display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, alignItems: 'start'} as never,
  textActions: {display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4,alignItems:'start'} as never,
  fullAction: {gridColumn: '1 / -1'} as never,
  actionGridStacked: {gridTemplateColumns: 'minmax(0, 1fr)'} as never,
  moreActionsBody: {borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10},
  mismatch: {marginTop: 14, borderRadius: radii.small, borderWidth: 1, borderColor: colors.accent, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10},
  mismatchGlyph: {width: 22, height: 22, textAlign: 'center', color: colors.onAccent, backgroundColor: colors.accent, borderRadius: 11, overflow: 'hidden', fontWeight: '900', lineHeight: 22},
  mismatchText: {flex: 1, color: colors.text, fontSize: 14, lineHeight: 20},
  profilePanel: {marginTop:14,borderTopWidth:1,borderColor:colors.border,paddingVertical:18},
  profileTitle: {color: colors.text, fontFamily: serif, fontSize: 32, lineHeight: 39, fontWeight: '400'},
  profileText: {color:colors.text,fontFamily:serif,fontSize:19,lineHeight:31,marginTop:8,maxWidth:620},
  profileValues: {flexDirection:'row',flexWrap:'wrap',columnGap:20,rowGap:5,marginTop:10},
  profileValue: {fontFamily:typography.body,color:colors.secondary,fontSize:editorialType.control,lineHeight:22},
  recipeGrid: {paddingTop:6,gap:22,alignItems:'stretch',marginBottom:24},
  section: {minWidth:0},
  sectionEyebrow: {color: colors.secondary, fontSize: editorialType.metadata,letterSpacing: 1.35, textTransform: 'uppercase'},
  sectionTitleRow: {minHeight: 50, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 16, rowGap: 0},
  sectionTitle: {color: colors.text, fontFamily: serif, fontSize: 33, lineHeight: 42, fontWeight: '400', flexShrink: 1},
  ingredientsList: {borderTopWidth: 1, borderTopColor: colors.border},
  ingredientRow: {minHeight: 66, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: 'row-reverse', gap:18},
  amount: {width:90,textAlign:'right',color: colors.accent, fontFamily: typography.latinDisplay, fontStyle: 'italic', fontSize: 22, lineHeight: 30},
  ingredientCopy: {flex: 1},
  ingredientLink: {minWidth: 44,minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start'},
  ingredientName: {fontFamily: typography.body, color: colors.text, fontSize:17,lineHeight:25},
  ingredientBrand: {color: colors.accent, fontSize: editorialType.metadata, lineHeight: 18, marginTop: 3},
  ingredientNote: {fontFamily: typography.body, color: colors.secondary, fontSize: editorialType.metadata, lineHeight: 18, marginTop: 3},
  optional: {color: colors.muted, fontSize: editorialType.metadata, fontWeight: '700', textTransform: 'uppercase', marginTop: 4},
  methodHeadingRow: {minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTopWidth: 1, borderTopColor: colors.border},
  methodMode: {color: colors.muted, fontSize: editorialType.metadata},
  originalButton: {minHeight: 44, justifyContent: 'center', paddingHorizontal: 8},
  originalButtonText: {color: colors.accent, fontSize: editorialType.control, fontWeight: '700'},
  steps: {gap: 18, marginTop: 18},
  step: {flexDirection: 'row', gap: 22},
  stepNumber: {width: 34, minHeight: 30, alignItems: 'center', justifyContent: 'flex-start'},
  stepNumberText: {color: colors.accent, fontFamily: typography.latinDisplay, fontStyle: 'italic', fontSize:29, lineHeight:34},
  stepText: {fontFamily: typography.body, flex:1, color:colors.text, fontSize:17, lineHeight:26, paddingTop: 2},
  serveLabel: {color: colors.muted, fontSize: editorialType.dataLabel, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase'},
  strengthFact: {minWidth:98,flexGrow:1.2},
  strengthLabel: {letterSpacing:0,textTransform:'none'},
  serveValue: {color: colors.text, fontFamily: serif, fontSize: editorialType.dataValue, marginTop: 6},
  strengthValue: {fontFamily:typography.latinDisplay},
  sourcePanel: {marginTop:28,paddingVertical:14,borderTopWidth:1,borderColor:colors.ruleStrong},
  sourceCopy: {flex: 1},
  sourceTitle: {color:colors.text,fontFamily:serif,fontSize:editorialType.metadata,lineHeight:21,marginTop:4},
  sourceMeta: {color: colors.secondary, fontSize: editorialType.metadata, lineHeight: 19, marginTop: 4},
  photoSourceBlock: {marginTop: 16},
  photoSourceLabel: {color: colors.accent, fontSize: editorialType.metadata, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase'},
  barBlock: {marginTop: 14},
  barLabel: {color: colors.accent, fontSize: editorialType.metadata, fontWeight: '800', textTransform: 'uppercase'},
  barName: {color: colors.text, fontSize: 14, marginTop: 4},
  endMark: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 13, marginTop: 56},
  endRule: {height: 1, width: 36, backgroundColor: colors.border},
  endLogo: {opacity: 0.55},
  notFound: {flex: 1, minHeight: 500, alignItems: 'center', justifyContent: 'center', padding: 24},
  notFoundTitle: {color: colors.text, fontFamily: serif, fontSize: 30, textAlign: 'center'},
  primaryButton: {...editorialPill.button, ...editorialPill.primary},
  primaryButtonText: {...editorialPill.label, color: colors.onAccent},
  pressed: {opacity: 0.7},
});
