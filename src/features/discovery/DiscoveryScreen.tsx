import {motionData} from '../motion/attributes';
import {DrinkName} from '../names/OriginalName';
import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {Link, router, useFocusEffect, useIsFocused, useLocalSearchParams} from 'expo-router';
import {ListBrowseAddButton, ListBrowseSelection} from '../favorites/ListBrowseSelection';
import {SafeAreaView} from 'react-native-safe-area-context';

import {ingredientTaxonomy} from '../../content/ingredients';
import {Fold} from '../workspace/ui';
import {availableDiscoveryResults} from '../../domain/discovery/available-results';
import type {ContextSelection} from '../../domain/context/types';
import {bottles} from '../../content/bottles';
import {compileMaterialResolver} from '../../domain/ingredients/canonical';
import {evaluateOwnedVersion, mergeOwnedPantry} from '../../domain/ingredients/presence';
import {decisionShelf} from '../../domain/making/presence-decisions';
import {appNavigationText} from '../../i18n/app-navigation';
import {editorialText as editorial} from '../../i18n/editorial';
import {usePantry} from '../../platform/PantryProvider';
import {useBottles} from '../../platform/BottleProvider';
import {Chip, PageTabs} from '../workspace/controls';
import {useDailyCover} from './useDailyCover';
import {DrinkCard, Statistic} from '../workspace/editorial';
import {catalogue} from '../../content/catalogue';
import type {Cocktail, Locale, SearchQuery, SearchResult} from '../../domain/contracts';
import {createDiscoveryRows} from '../../domain/discovery/layout';
import {
  type DiscoveryPaginationState,
  discoveryQueryFingerprint,
  hasDiscoveryFilters,
  loadMoreDiscoveryPage,
  DISCOVERY_UNFILTERED_INITIAL_LIMIT,
  DISCOVERY_FILTERED_INITIAL_LIMIT,
} from '../../domain/discovery/pagination';
import {searchCocktails} from '../../domain/search';
import {t} from '../../i18n/ui';
import type {UiKey} from '../../i18n/keys';
import {media} from '../../media';
import {useApp} from '../../platform/AppProvider';
import {colors, editorialType, radii, typography} from '../../theme/tokens';
import {discoverySearchId, focusDiscoverySearch, PhotoFrame, serif, useReduceMotion, useViewport} from './components';
import FilterSheet, {FilterFields} from './FilterSheet';
import {selectedDiscoveryFilters} from './result-filters';
import {MotionTransition, useMotionEnabled} from '../motion';
import {FavoriteButton} from '../favorites/FavoriteButton';
import {favoriteCopy} from '../../i18n/favorites';
import {SelectionChip} from './components';
import {lib} from '../../i18n/library';
import {BrandMark} from '../brand/BrandIdentity';
import {EditorialTitle,Heading,editorialName} from '../navigation/Heading';
import {discoveryText, discoveryResultCount} from '../../i18n/discovery';
import {ContextPicks} from '../context/ContextPicks';
import {recipeCategoryText} from '../../i18n/recipe-categories';
import {PersonalDiscovery} from './PersonalDiscovery';
import type {DiscoveryRecommendation} from '../../domain/taste';
import {RecommendationReason} from '../taste/RecommendationReason';
import {recommendationText} from '../../i18n/recommendations';
import {tm} from '../../i18n/taste';
import {useTaste} from '../../platform/TasteProvider';

let discoveryPagination: DiscoveryPaginationState | undefined;
let lastPresentation: 'grid' | 'list' | undefined;
let lastSort: 'relevance' | 'name' | undefined;
let lastOnlyAvailable = false;
const cocktailsById = new Map(catalogue.cocktails.map(cocktail => [cocktail.id,cocktail]));
const cabinetResolver = compileMaterialResolver(catalogue);

function preferenceCount(query: SearchQuery) {
  return [query.bases, query.brandIds, query.ingredientIds, query.excludedIngredientIds, query.methods, query.flavours, query.tastes, query.strengths, query.approachability, query.excluded]
    .reduce<number>((sum, values) => sum + (values?.length ?? 0), Number(Boolean(query.preparationDisclosed)));
}

function CocktailCard({
  cocktail,
  result,
  locale,
  listId,
  feature = false,
  stretch = false,
  compact,
  recommendation,
  indexView,
  ready,
}: {
  cocktail: Cocktail;
  result: Pick<SearchResult,'selectedVersionId'>;
  locale: Locale;
  listId?: string;
  feature?: boolean;
  stretch?: boolean;
  compact: boolean;
  recommendation?:DiscoveryRecommendation;
  indexView?: boolean;
  ready?: boolean;
}) {
  const taste=useTaste();
  const asset = media[cocktail.id];
  const [hovered, setHovered] = useState(false);
  const motionEnabled = useMotionEnabled();
  const version = catalogue.versions.find(version => version.id === result.selectedVersionId);
  const origin = version?.origin;
  const primaryReason=recommendation?.reasons.find(reason=>reason.kind==='liked-version'||reason.kind==='disliked-version')
    ??recommendation?.reasons.find(reason=>reason.kind==='learned-combination')
    ??recommendation?.reasons.find(reason=>reason.kind==='liked-flavour')
    ??recommendation?.reasons.find(reason=>reason.kind==='sweet-caution'||reason.kind==='strong-caution');
  const reasonText=recommendation?.kind==='explore'?recommendationText(locale,'explorationReason')
    :primaryReason?.kind==='disliked-version'?tm(locale,'dislikedVersion')
    :recommendationText(locale,primaryReason?.kind==='liked-version'?'exactReason':primaryReason?.kind==='learned-combination'?'learnedReason':primaryReason?.kind==='liked-flavour'?'explicitFlavourReason':primaryReason?'cautiousReason':'diversityReason');
  return (
    <View {...(recommendation?{}:motionData({motionItem: cocktail.id}))} style={styles.cardCellContent}>
      <Link
        asChild
        href={{
          pathname: '/cocktails/[id]',
          params: {id: cocktail.id, version: result.selectedVersionId, from: 'discover', ...(listId ? {listId} : {})},
        } as never}
      >
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${cocktail.name[locale]}. ${t(locale, 'viewRecipe')}`}
          onHoverIn={() => setHovered(true)}
          onHoverOut={() => setHovered(false)}
          style={styles.card}
        >
          {indexView ? <View style={styles.indexRow}>
            <View {...motionData({motionPhoto: cocktail.id})} style={styles.indexPhoto}>
              <PhotoFrame asset={asset} locale={locale} ratio={1} thumbnail borderRadius={0}/>
            </View>
            <View style={styles.indexCopy}>
              <DrinkName cocktail={cocktail} locale={locale} style={styles.indexName}/>
              {ready && <Text style={styles.ready}>✓ {editorial(locale,'ready')}</Text>}
            </View>
            {version?.strength && <Text style={styles.indexStrength}>{t(locale,`strength.${version.strength}` as UiKey)}</Text>}
          </View> : <DrinkCard style={stretch&&styles.stretchCard} copyStyle={styles.cardCopy} photo={
            <View {...(recommendation?{}:motionData({motionPhoto: cocktail.id}))} style={[styles.cardPhoto,stretch&&styles.stretchCard]}>
              <View {...motionData({motionPhotoHover:'owned'})} style={[styles.cardPhotoSurface,stretch&&styles.stretchCard, Platform.OS === 'web' && motionEnabled && styles.cardPhotoMotion, hovered && motionEnabled && styles.cardPhotoHovered]}>
                <PhotoFrame asset={asset} locale={locale} ratio={feature ? 4 / 5 : 4 / 3} fill={stretch} thumbnail={!feature&&compact} borderRadius={0} />
              </View>
            </View>}>
              <DrinkName cocktail={cocktail} locale={locale} style={[styles.cardTitle,compact&&styles.cardTitleCompact,feature&&styles.featureTitle]}/>
              <Text style={styles.cardCategory} numberOfLines={1}>{origin ? recipeCategoryText(locale,origin.kind) : t(locale, cocktail.category as UiKey)}
                {version && ` · ${version.label[locale]}`}</Text>
              {ready && <Text style={styles.ready}>✓ {editorial(locale,'ready')}</Text>}
            </DrinkCard>}

        </Pressable>
      </Link>
      {listId ? <ListBrowseAddButton key={result.selectedVersionId} listId={listId} versionId={result.selectedVersionId} locale={locale} /> : null}
      <View style={[styles.cardFavorite, indexView && styles.indexFavorite]}>
        <FavoriteButton versionId={result.selectedVersionId} locale={locale} compact />
      </View>
      {asset?.origin === 'ai-generated' || asset?.origin === 'ai-styled' ? null : asset ? <Text style={styles.credit}>{asset.author}{asset.license ? ` · ${asset.license}` : ''}</Text> : null}
      {recommendation&&recommendation.kind!=='discovery'?<RecommendationReason locale={locale} label={recommendationText(locale,recommendation.kind==='explore'?'explore':recommendation.meanUtility>0?'familiar':'memory')} text={reasonText} evidenceId={primaryReason?.feedbackIds[0]} disabled={taste.saving||Boolean(taste.error)}/>:null}
    </View>
  );
}

export default function DiscoveryScreen() {
  const focused=useIsFocused();
  const params = useLocalSearchParams<{listId?: string | string[]; search?: string}>();
  const listId = (Array.isArray(params.listId) ? params.listId[0] : params.listId) || undefined;
  const {locale, query, setQuery, motionPaused} = useApp();
  const {width} = useViewport();
  const reduceMotion = useReduceMotion();
  const scrollRef = useRef<ScrollView>(null);
  const filterTriggerRef = useRef<{focus?: () => void} | null>(null);
  const inlineFilterFocus = useRef<Element | null>(null);
  const inlineFilterQuery = useRef<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draft, setDraft] = useState<SearchQuery>(query);
  const [collectionsOpen, setCollectionsOpen] = useState(Boolean(query.collection || query.preparationDisclosed));
  const [presentation, setPresentation] = useState(lastPresentation);
  const [sort, setSort] = useState(lastSort);
  const [onlyAvailable, setOnlyAvailable] = useState(lastOnlyAvailable);
  useEffect(() => { lastOnlyAvailable = onlyAvailable; }, [onlyAvailable]);
  const pantry = usePantry();
  const ownedBottles = useBottles();
  const {coverId} = useDailyCover();
  const [contextSelection, setContextSelection] = useState<ContextSelection>({});
  const cabinetReady = pantry.hydrated && pantry.storageAvailable && !pantry.error && ownedBottles.hydrated && !ownedBottles.error;
  const readyIds = useMemo(() => {
    const ids = new Set<string>();
    if (!cabinetReady || (!pantry.pantry.ingredientIds.length && !ownedBottles.ids.length)) return ids;
    const actual = mergeOwnedPantry(pantry.pantry,bottles.filter(bottle => ownedBottles.ids.includes(bottle.id)));
    for (const version of catalogue.versions) {
      const match = evaluateOwnedVersion(catalogue,version,actual,cabinetResolver);
      if (match && decisionShelf(match) === 'ready') ids.add(version.id);
    }
    return ids;
  }, [cabinetReady, pantry.pantry, ownedBottles.ids]);
  const filtered = hasDiscoveryFilters(query) || onlyAvailable;
  const indexView = (presentation ?? (!filtered && !listId ? 'list' : 'grid')) === 'list';
  const order = sort ?? 'relevance';
  const queryFingerprint = discoveryQueryFingerprint(query, locale);
  const fingerprint = JSON.stringify([queryFingerprint,onlyAvailable,indexView,order,listId]);
  const initialLimit = filtered ? DISCOVERY_FILTERED_INITIAL_LIMIT : DISCOVERY_UNFILTERED_INITIAL_LIMIT;
  const [pagination, setPagination] = useState<DiscoveryPaginationState>(() =>
    discoveryPagination?.fingerprint === fingerprint ? discoveryPagination : {fingerprint,limit:initialLimit,scrollY:0});
  const results = useMemo(() => {
    const searched = searchCocktails(catalogue,{...query,locale});
    const allowed = onlyAvailable ? availableDiscoveryResults(searched,readyIds) : searched;
    if (order === 'relevance') return allowed;
    const names = new Intl.Collator(locale,{sensitivity:'base',numeric:true});
    return allowed.sort((left,right) => names.compare(cocktailsById.get(left.cocktailId)?.name[locale] ?? left.cocktailId,
      cocktailsById.get(right.cocktailId)?.name[locale] ?? right.cocktailId));
  }, [query,locale,onlyAvailable,readyIds,order]);
  const hasClassic = results.some(result => cocktailsById.get(result.cocktailId)?.category === 'classic');
  const activePagination = pagination.fingerprint === fingerprint ? pagination : {fingerprint,limit:initialLimit,scrollY:0};
  const visibleResults = results.slice(0, activePagination.limit);
  const compact = width <= 760;
  const compactTitleSize = Math.min(64, width * .16);
  const hasSidebar = filtered && !compact;
  const gutter = compact ? 20 : width >= 1200 ? 64 : 34;
  const columns = indexView ? (compact ? 1 : width >= 1200 && !hasSidebar ? 3 : 2) : compact || width < 1200 ? 2 : 3;
  const columnGap = compact ? 14 : 24;
  const cardData = visibleResults.flatMap((result) => {
    const cocktail = cocktailsById.get(result.cocktailId);
    return cocktail ? [{cocktail, result}] : [];
  });
  const resultRows = columns === 1 ? cardData.map(item => [item]) : createDiscoveryRows(cardData, columns);
  const selectedFilters = selectedDiscoveryFilters(locale,query);
  const collectionCount = Number(Boolean(query.collection)) + Number(Boolean(query.preparationDisclosed));

  useFocusEffect(useCallback(() => {
    const preserveViewport = inlineFilterQuery.current === queryFingerprint;
    inlineFilterQuery.current = null;
    const restored = discoveryPagination?.fingerprint === fingerprint ? discoveryPagination : {
      fingerprint,limit:initialLimit,scrollY:preserveViewport ? discoveryPagination?.scrollY ?? 0 : 0,
    };
    discoveryPagination = restored;
    setPagination(restored);
    if (preserveViewport) return;
    const frame = requestAnimationFrame(() => scrollRef.current?.scrollTo({y: restored.scrollY, animated: false}));
    return () => cancelAnimationFrame(frame);
  }, [fingerprint, initialLimit, queryFingerprint]));

  useFocusEffect(useCallback(() => {
    if (params.search !== '1') return;
    const frame = requestAnimationFrame(() => {
      focusDiscoverySearch();
      router.setParams({search: undefined});
    });
    return () => cancelAnimationFrame(frame);
  }, [params.search]));

  useLayoutEffect(() => {
    const control = inlineFilterFocus.current;
    inlineFilterFocus.current = null;
    if (control && !control.isConnected && document.activeElement === document.body) {
      filterTriggerRef.current?.focus?.();
    } else if (control && inlineFilterQuery.current === queryFingerprint && document.activeElement === control) {
      control.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }, [query, queryFingerprint]);

  const openFilters = () => {
    setDraft(query);
    setFilterOpen(true);
  };
  const closeFilters = () => setFilterOpen(false);
  const applyFilters = () => {
    setQuery({...draft, text: query.text});
    closeFilters();
  };
  const resetFilters = () => setDraft({text: query.text});
  const setInlineFilters = (next: SearchQuery, preserveViewport = false) => {
    inlineFilterFocus.current = Platform.OS === 'web' ? document.activeElement : null;
    const nextFingerprint = discoveryQueryFingerprint(next, locale);
    inlineFilterQuery.current = preserveViewport && nextFingerprint !== queryFingerprint && (hasDiscoveryFilters(next) || onlyAvailable)
      ? nextFingerprint : null;
    setQuery(next);
  };
  const clearFilters = () => {
    setDraft({});
    setInlineFilters({});
    setOnlyAvailable(false);
  };
  const loadMore = () => {
    const current = discoveryPagination?.fingerprint === fingerprint
      ? discoveryPagination
      : activePagination;
    const next = loadMoreDiscoveryPage(current, results.length);
    discoveryPagination = next;
    setPagination(next);
  };

  const collectionsToggle = (
    <Pressable aria-expanded={collectionsOpen} accessibilityRole="button"
      accessibilityLabel={discoveryText(locale, collectionsOpen ? 'hideCollections' : 'showCollections')}
      accessibilityState={{expanded:collectionsOpen}} onPress={() => setCollectionsOpen(open => !open)}
      style={({pressed}) => [styles.secondaryLink,pressed&&styles.pressed]}>
      <Text style={styles.secondaryLinkText}>{discoveryText(locale,'collections')} {collectionsOpen ? '−' : '+'}</Text>
      {collectionCount ? <Text style={styles.secondaryCount}>{collectionCount}</Text> : null}
    </Pressable>
  );
  const toolbar = (selector?: React.ReactNode) => (
    <View style={[styles.controlRow,compact&&styles.controlRowCompact]}>
      <View style={[styles.categoryTabs,compact&&styles.categoryTabsCompact]}>
        {(['all', 'classic', 'competition', 'bar'] as const).map(category => {
          const selected = category === 'all' ? !query.recipeCategory : query.recipeCategory === category;
          return <Pressable key={category} accessibilityRole="button" accessibilityState={{selected}} aria-pressed={selected}
            onPress={() => setQuery({...query, recipeCategory: category === 'all' ? undefined : category})}
            style={[styles.categoryTab,selected&&styles.categoryTabActive]}>
            <Text style={[styles.categoryTabText,compact&&styles.categoryTabTextCompact,selected&&styles.categoryTabTextActive]}>
              {recipeCategoryText(locale, category)}
            </Text>
          </Pressable>;
        })}
        {!compact&&collectionsToggle}
      </View>
      <View style={styles.secondaryActions}>
        {compact&&collectionsToggle}
        {selector}
        <Pressable ref={filterTriggerRef as never} aria-expanded={filterOpen} accessibilityRole="button"
          accessibilityState={{expanded:filterOpen}} accessibilityLabel={discoveryText(locale,'filters')} onPress={openFilters}
          style={({pressed}) => [styles.filterButton,pressed&&styles.pressed]}>
          <Text style={styles.filterButtonText}>{discoveryText(locale,'filters')}</Text>
          <Text aria-hidden style={styles.filterIcon}>↗</Text>
          {preferenceCount(query) > 0 ? <View style={styles.filterCount}><Text style={styles.filterCountText}>{preferenceCount(query)}</Text></View> : null}
        </Pressable>
        <Link href="/ingredients" asChild>
          <Pressable accessibilityRole="link" style={styles.searchLibrary}>
            <Text style={styles.filterButtonText}>{discoveryText(locale,'ingredientLibrary')}</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={[]}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.page, {paddingHorizontal: gutter}]}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={80}
        onScroll={(event) => {
          discoveryPagination = {
            ...activePagination,
            scrollY: Math.max(0, event.nativeEvent.contentOffset.y),
          };
        }}
      >
        <View style={styles.shell}>
          <View {...motionData({sceneContent:''})}>
          <View {...motionData({motionPart: 'title'})} style={[styles.collectionHeading,compact&&styles.collectionHeadingCompact]}>
            {listId ? <ListBrowseSelection listId={listId} locale={locale} /> :
              <Heading level={1} accessibilityLabel={t(locale,'browseMode')}
                style={[styles.pageTitle,width<1200&&styles.pageTitleMiddle,
                  compact&&{fontSize:compactTitleSize,lineHeight:compactTitleSize,letterSpacing:-compactTitleSize*.03}]}>
                <EditorialTitle title="Cocktail Index"/>
              </Heading>}
            {!listId && <View style={styles.headingCaption}>
              {editorialName(locale,locale==='zh'?'发现酒单':editorial(locale,'index'))&&<Text testID="editorial-local-title" style={styles.indexLocal}>{locale==='zh'?'发现酒单':editorial(locale,'index')}</Text>}
              <Text style={styles.resultsTitle}>{editorial(locale,'catalogueSize',String(catalogue.cocktails.length))}</Text>
            </View>}
          </View>
          <View {...motionData({motionSearch: ''})} style={styles.searchPanel}>
              <View style={styles.searchField}>
                <Text aria-hidden style={styles.searchGlyph}>⌕</Text>
                <TextInput
                  nativeID={discoverySearchId}
                  accessibilityLabel={t(locale, 'searchPlaceholder')}
                  autoCapitalize="none"
                  autoCorrect={false}
                  clearButtonMode="while-editing"
                  onChangeText={(text) => {
                    setQuery({...query, text: text || undefined});
                  }}
                  placeholder={compact ? appNavigationText(locale, 'searchRecipes') : t(locale, 'searchPlaceholder')}
                  placeholderTextColor={colors.muted}
                  returnKeyType="search"
                  style={[styles.searchInput, compact && styles.searchInputCompact]}
                  value={query.text ?? ''}
                />
              </View>
          </View>
          {!listId ? <ContextPicks locale={locale} query={query} selection={contextSelection} onSelect={setContextSelection}
            availableVersionIds={onlyAvailable ? readyIds : undefined} toolbar={toolbar}/> : toolbar()}
          {collectionsOpen ? (
            <View style={styles.collectionFilters}>
              <SelectionChip label={favoriteCopy(locale).all} selected={!query.collection} onPress={() => setQuery({...query, collection: undefined})} />
              <SelectionChip label={favoriteCopy(locale).japan} selected={query.collection === 'japan'} onPress={() => setQuery({...query, collection: 'japan'})} />
              <SelectionChip label={lib(locale,'documented')} selected={Boolean(query.preparationDisclosed)} onPress={()=>setQuery({...query,preparationDisclosed:!query.preparationDisclosed})}/>
            </View>
          ) : null}
          {!listId&&!query.text?.trim()?<PersonalDiscovery query={query} locale={locale} compact={compact} gap={columnGap}
            excludeId={filtered ? undefined : coverId} availableVersions={onlyAvailable?readyIds:undefined} renderCard={(item,index,stretch)=>{
            const cocktail=cocktailsById.get(item.cocktailId);if(!cocktail)return null;
            return <CocktailCard cocktail={cocktail} result={item} recommendation={item} locale={locale}
              feature={index===0} stretch={stretch} compact={compact} ready={readyIds.has(item.selectedVersionId)}/>;
          }}/>:null}
          <View testID="discovery-catalogue">
          <View style={[styles.resultsHeader,compact&&styles.resultsHeaderCompact]}>
            <View style={styles.resultsHeadingLine}>
              {filtered ? <Statistic value={results.length} label={editorial(locale,'results')} style={styles.statistic}/> :
                <Heading level={2} style={[styles.resultsEyebrow,compact&&styles.resultsEyebrowCompact]}>{editorial(locale,'index')}</Heading>}
              <Text style={styles.resultsTitle}>{discoveryResultCount(locale, visibleResults.length, results.length)}</Text>
            </View>
            <View style={styles.resultTools}>
              <PageTabs mode="buttons" items={[{key:'relevance',label:editorial(locale,'relevance')},{key:'name',label:editorial(locale,'name')}]}
                selected={order} onSelect={value=>{lastSort=value;setSort(value);}}/>
              <PageTabs mode="buttons" items={[{key:'grid',label:editorial(locale,'grid')},{key:'list',label:editorial(locale,'list')}]}
                selected={indexView?'list':'grid'} onSelect={value=>{lastPresentation=value;setPresentation(value);}}/>
            </View>
          </View>
          <View style={styles.filterTools}>
            <Chip role="checkbox" label={editorial(locale,'available')} selected={onlyAvailable} disabled={!cabinetReady}
              onPress={()=>setOnlyAvailable(value=>!value)}/>
            {!cabinetReady&&(pantry.error||ownedBottles.error||!pantry.storageAvailable)?
              <Text accessibilityRole="alert" style={styles.resultsTitle}>{editorial(locale,'cabinetUnavailable')}</Text>:null}
            {selectedFilters.map(filter=><Pressable key={filter.key} accessibilityRole="button"
              accessibilityLabel={`${editorial(locale,'remove')} · ${filter.label}`} onPress={()=>setInlineFilters(filter.next)} style={styles.removeChip}>
              <Text style={styles.clearText}>{filter.label} ×</Text>
            </Pressable>)}
            {filtered ? <Pressable accessibilityRole="button" onPress={clearFilters} style={styles.clearButton}>
              <Text style={styles.clearText}>{t(locale, 'clear')}</Text>
            </Pressable> : null}
          </View>
          <View style={[styles.resultBody,hasSidebar&&styles.resultColumns]}>
          {hasSidebar && !filterOpen && <View style={[styles.filtersRail,width < 1200 && styles.filtersRailMiddle]}>
            <Heading level={2} style={styles.railTitle}>{discoveryText(locale,'filterTitle')}</Heading>
            <FilterFields draft={query} locale={locale} onChange={next=>setInlineFilters(next,true)}/>
          </View>}
          <View style={styles.resultContent}>

          {filtered && results.length > 0 && !hasClassic && !query.recipeCategory ? (
            <View style={styles.notice}><Text style={styles.noticeText}>{t(locale, 'noClassics')}</Text></View>
          ) : null}

          <MotionTransition changeKey={`${fingerprint}:${activePagination.limit}`} kind="card" disabled={!focused||Boolean(query.text)}>{results.length ? (
            <View style={[styles.grid,indexView&&styles.indexGrid]}>
              {resultRows.map((items, rowIndex) => (
                <View key={items[0]?.cocktail.id ?? `row-${rowIndex}`} style={[styles.gridRow, {gap: columnGap}]}>
                  {items.map(({cocktail, result}) => (
                    <View key={cocktail.id} style={styles.gridCell}>
                      <CocktailCard {...{cocktail, result, locale, listId, compact,indexView}} ready={readyIds.has(result.selectedVersionId)} />
                    </View>
                  ))}
                  {Array.from({length: columns - items.length}, (_, spacerIndex) => (
                    <View key={`spacer-${spacerIndex}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.gridSpacer} />
                  ))}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>{t(locale, 'noResults')}</Text>
              <Text style={styles.emptyHint}>{t(locale, 'noResultsHint')}</Text>
              <Pressable accessibilityRole="button" onPress={openFilters} style={({pressed}) => [styles.emptyButton, pressed && styles.pressed]}>
                <Text style={styles.emptyButtonText}>{t(locale, 'refine')}</Text>
              </Pressable>
              {query.text ? (
                <Pressable accessibilityRole="button" onPress={clearFilters} style={styles.emptyClearButton}>
                  <Text style={styles.clearText}>{t(locale, 'clear')}</Text>
                </Pressable>
              ) : null}
            </View>
          )}

          </MotionTransition>
          {visibleResults.length < results.length ? (
            <Pressable accessibilityRole="button" onPress={loadMore} style={({pressed}) => [styles.loadMoreButton, pressed && styles.pressed]}>
              <Text style={styles.loadMoreText}>{discoveryText(locale, 'loadMore')}</Text>
            </Pressable>
          ) : null}
          </View>
          </View>
          </View>
          <View style={styles.endMark}><View style={styles.endRule} /><View style={styles.endLogo}><BrandMark size={20} decorative /></View><View style={styles.endRule} /></View>
          <Fold title={t(locale,'credits')}><Pressable accessibilityRole="link" onPress={()=>void Linking.openURL(ingredientTaxonomy.url)} style={styles.secondaryLink}><Text style={styles.secondaryLinkText}>{ingredientTaxonomy.title} ↗</Text></Pressable><Pressable accessibilityRole="link" onPress={()=>void Linking.openURL(ingredientTaxonomy.licenseUrl)} style={styles.secondaryLink}><Text style={styles.secondaryLinkText}>{ingredientTaxonomy.license} ↗</Text></Pressable></Fold>
          </View>
        </View>
      </ScrollView>
      <FilterSheet visible={filterOpen} locale={locale} draft={draft} onChange={setDraft} onApply={applyFilters} onReset={resetFilters} onClose={closeFilters} triggerRef={filterTriggerRef} pauseMotion={motionPaused || reduceMotion} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: 'transparent'},
  page: {minHeight: '100%', paddingBottom: 80},
  shell: {width: '100%', maxWidth: 1600, alignSelf: 'center'},
  collectionHeading: {marginTop:32,flexDirection:'row',flexWrap:'wrap',alignItems:'center',columnGap:24,rowGap:4},
  collectionHeadingCompact: {marginTop:13,alignItems:'flex-start',flexDirection:'column'},
  headingCaption: {minWidth:0,gap:3},
  indexLocal:{fontFamily:typography.body,fontSize:19,lineHeight:24,color:colors.text},
  pageTitle: {color:colors.accent,fontFamily:typography.latinDisplay,maxWidth:'100%',fontSize:112,lineHeight:111,letterSpacing:-3.36},
  pageTitleMiddle: {fontSize:88,lineHeight:90,letterSpacing:-2.64},
  searchPanel: {width:'100%',marginTop:9,borderBottomWidth:1,borderBottomColor:colors.text},
  searchField: {minHeight:52,minWidth:0,flexDirection:'row',alignItems:'center',gap:11},
  searchGlyph: {color:colors.text,fontSize:26},
  searchInput: {fontFamily:typography.body,flex:1,minWidth:0,minHeight:52,color:colors.text,fontSize:27},
  searchInputCompact: {fontSize:18,minHeight:48},
  filterButton: {minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5},
  filterIcon: {color: colors.secondary, fontSize: editorialType.control},
  filterButtonText: {color: colors.secondary, fontSize: editorialType.control},
  searchLibrary: {minHeight:44,minWidth:44,justifyContent:'center'},
  filterCount: {minWidth: 22, height: 22, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.panel},
  filterCountText: {color: colors.accent, fontSize: editorialType.control, fontWeight: '800'},
  controlRow: {flexDirection:'row',flexWrap:'wrap',alignItems:'flex-start',justifyContent:'space-between',columnGap:20,marginTop:6},
  controlRowCompact: {flexDirection:'column',justifyContent:'flex-start'},
  categoryTabsCompact: {columnGap:9},
  categoryTabs: {maxWidth:'100%',flexDirection:'row',flexWrap:'wrap',columnGap:12},
  categoryTab: {minHeight:44,minWidth:44,justifyContent:'center',borderBottomWidth:1,borderBottomColor:'transparent'},
  categoryTabActive: {borderBottomColor:colors.accent},
  categoryTabText: {fontFamily:typography.body,color:colors.secondary,fontSize:editorialType.control},
  categoryTabTextCompact: {fontSize:editorialType.compactControl},
  categoryTabTextActive: {color:colors.accent},
  secondaryActions: {maxWidth:'100%',minHeight:44,flexDirection:'row',alignItems:'center',flexWrap:'wrap',columnGap:12},
  secondaryLink: {minHeight:44,minWidth:44,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:2,gap:7},
  secondaryLinkText: {color: colors.accent, fontSize: editorialType.control, lineHeight: 18},
  secondaryCount: {minWidth: 22, height: 22, borderRadius: 10, paddingHorizontal: 5, textAlign: 'center', color: colors.onAccent, backgroundColor: colors.accent, fontSize: editorialType.control, lineHeight: 22, fontWeight: '800'},
  collectionFilters: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingVertical: 10},
  resultsHeader: {marginTop:26,paddingBottom:13,borderBottomWidth:1,borderBottomColor:colors.ruleStrong,
    flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12},
  resultsHeaderCompact: {gap:7},
  resultsHeadingLine: {minWidth: 0,maxWidth: '100%',flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:15},
  resultsEyebrow: {fontFamily:typography.display,fontSize:61,lineHeight:66,color:colors.text,maxWidth:'100%',flexShrink:1},
  resultsEyebrowCompact: {fontSize:44,lineHeight:52},
  resultsTitle: {flexShrink: 1,maxWidth: '100%',color:colors.secondary,fontSize:editorialType.metadata,lineHeight:18},
  statistic: {flexDirection:'row',alignItems:'baseline',gap:10},
  resultTools: {flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:10,maxWidth:'100%'},
  filterTools: {flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8,marginVertical:11},
  removeChip: {minHeight:44,justifyContent:'center',paddingHorizontal:12,borderWidth:1,borderColor:colors.controlBorder,borderRadius:radii.pill},
  clearButton: {minHeight:44,justifyContent:'center',paddingHorizontal:10},
  clearText: {color:colors.accent,fontSize:editorialType.control},
  resultBody: {marginTop:10},
  resultColumns: {flexDirection:'row',alignItems:'flex-start',gap:30},
  filtersRail: {width:255,gap:16,borderTopWidth:1,borderColor:colors.ruleStrong,paddingTop:10},
  filtersRailMiddle: {width:223},
  railTitle: {fontFamily:typography.body,color:colors.accent,fontSize:22,lineHeight:30},
  resultContent: {flex:1,minWidth:0},
  notice: {marginBottom: 6, borderLeftWidth: 2, borderLeftColor: colors.accent, paddingVertical: 11, paddingHorizontal: 14, backgroundColor: colors.panel},
  noticeText: {color: colors.secondary, fontSize: 14, lineHeight: 20},
  grid: {gap:23, paddingBottom:24},
  indexGrid: {gap:0},
  gridRow: {flexDirection: 'row', alignItems: 'flex-start'},
  gridCell: {flex: 1, minWidth: 0},
  gridSpacer: {flex: 1},
  cardCellContent: {flex: 1},
  card: {flex: 1, backgroundColor: 'transparent'},
  stretchCard: {flexGrow:1},
  cardPhoto: {width: '100%',overflow:'hidden'},
  cardPhotoSurface: {width:'100%'},
  cardPhotoMotion: {transitionProperty:'transform',transitionDuration:'1.2s',transitionTimingFunction:'cubic-bezier(.22,1,.36,1)'} as never,
  cardPhotoHovered: {transform:[{scale:1.07}]},
  cardFavorite: {position:'absolute',top:7,right:7},
  indexFavorite: {top:9,right:4},
  cardCopy: {paddingVertical:7,minWidth:0},
  indexRow: {minHeight:74,flexDirection:'row',alignItems:'center',gap:11,paddingRight:51,
    borderBottomWidth:1,borderColor:colors.border,paddingVertical:8},
  indexPhoto: {width:52,flexShrink:0},
  indexCopy: {flex:1,minWidth:0},
  indexName: {fontFamily:typography.body,color:colors.text,fontSize:19,lineHeight:25},
  indexStrength: {fontSize:editorialType.metadata,lineHeight:18,color:colors.secondary,maxWidth:'25%',flexShrink:1},
  ready: {color:colors.accent,fontSize:editorialType.control,lineHeight:20},
  cardCategory: {color:colors.muted,fontSize:editorialType.metadata,lineHeight:18,minWidth:0},
  cardTitle: {color:colors.text,fontFamily:serif,fontSize:22,lineHeight:27,fontWeight:'400'},
  cardTitleCompact: {fontSize:18,lineHeight:25},
  featureTitle: {fontSize:30,lineHeight:36},
  credit: {color: colors.muted, fontSize: editorialType.caption, lineHeight: 17, marginTop: 7},
  emptyState: {minHeight: 350, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border, padding: 30},
  emptyTitle: {color: colors.text, fontFamily: serif, fontSize: 36, lineHeight: 43, marginTop: 14, textAlign: 'center'},
  emptyHint: {color: colors.secondary, fontSize: 14, lineHeight: 21, maxWidth: 400, textAlign: 'center', marginTop: 9},
  emptyButton: {minHeight: 48, borderRadius: radii.pill, backgroundColor: colors.accent, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', marginTop: 20},
  emptyButtonText: {color: colors.onAccent, fontSize: editorialType.control, fontWeight: '700'},
  emptyClearButton: {minHeight: 44, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', marginTop: 8},
  loadMoreButton: {minHeight: 54, minWidth: 180, marginTop: 32, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.border, alignSelf: 'center', paddingHorizontal: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center'},
  loadMoreText: {color: colors.text, fontSize: editorialType.control},
  endMark: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 13, marginTop: 64},
  endRule: {height: 1, width: 48, backgroundColor: colors.border},
  endLogo: {opacity: 0.55},
  pressed: {opacity: 0.7},
});
