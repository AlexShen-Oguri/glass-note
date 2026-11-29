import {PageHeader} from '../navigation/Heading';
import {DrinkCard} from '../workspace/editorial';
import {FavoriteListCover} from './FavoriteListCover';
import {PageTabs} from '../workspace/controls';
import {motionData} from '../motion/attributes';
import {MotionModal} from '../motion/primitives';
import {DrinkName} from '../names/OriginalName';
import {plainVersionLabel} from '../recipe/versionLabel';
import React, {useEffect, useMemo, useState} from 'react';
import {KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {FavoriteList} from '../../domain/favorites';
import type {Locale} from '../../domain/contracts';
import {catalogue} from '../../content/catalogue';
import {matchVersion} from '../../domain/search';
import {favoriteCopy} from '../../i18n/favorites';
import {favoriteListText} from '../../i18n/favorite-lists';
import {persistenceText} from '../../i18n/local-persistence';
import {t} from '../../i18n/ui';
import {media} from '../../media';
import {useApp} from '../../platform/AppProvider';
import {useFavorites} from '../../platform/FavoritesProvider';
import {colors, editorialLayout, editorialType} from '../../theme/tokens';
import {PhotoFrame, serif, useViewport} from '../discovery/components';
import {useMotionEnabled} from '../motion';
import {FavoriteButton} from './FavoriteButton';
import {FavoriteListDetail} from './FavoriteListDetail';
import {favoriteStyles as styles} from './favoritesStyles';
import {countDrinks, createStableListId, isSuccessfulMutation, mutationMessage, nowIso} from './favoriteListHelpers';

function localize(value: Record<Locale, string> | undefined, locale: Locale): string {
  return value?.[locale] || value?.en || '';
}

type FavoritesApi = ReturnType<typeof useFavorites>;

function CreateListModal({locale, visible, favorites, onClose, onCreated}: {locale: Locale; visible: boolean; favorites: FavoritesApi; onClose: () => void; onCreated: (id: string) => void}) {
  const {hydrated, error, saving} = favorites;
  const [name, setName] = useState(favoriteListText(locale, 'defaultListName'));
  const [pending, setPending] = useState<{id: string; name: string; now: string} | null>(null);
  const [busy, setBusy] = useState(false);
  const [failedWrite, setFailedWrite] = useState(false);
  const [feedback, setFeedback] = useState<{kind: 'success' | 'error'; text: string} | null>(null);
  const motionEnabled = useMotionEnabled();
  const readBlocked = !hydrated || error === 'read';
  useEffect(() => {
    if (visible && !pending && !busy) setName(favoriteListText(locale, 'defaultListName'));
  }, [busy, locale, pending, visible]);
  const close = () => {
    if (!busy) onClose();
  };
  const create = async () => {
    if (busy || readBlocked || saving) return;
    const payload = pending ?? {id: createStableListId(), name: name.trim(), now: nowIso()};
    if (!payload.name) return;
    setPending(payload);
    setBusy(true);
    setFeedback(null);
    setFailedWrite(false);
    const result = await favorites.createList(payload);
    if (isSuccessfulMutation(result)) {
      setFeedback({kind: 'success', text: favoriteListText(locale, 'listCreated')});
      setPending(null);
      setFailedWrite(false);
      onCreated(result.listId ?? payload.id);
      onClose();
    } else {
      setFeedback({kind: 'error', text: mutationMessage(locale, result)});
      setFailedWrite(result.status === 'write-failed');
    }
    setBusy(false);
  };
  const retryPendingWrite = async () => {
    if (!pending || busy || readBlocked || saving || !failedWrite) return;
    setBusy(true);
    const ok = await favorites.retry();
    if (ok) {
      setFeedback({kind: 'success', text: favoriteListText(locale, 'listCreated')});
      setFailedWrite(false);
      onCreated(pending.id);
      setPending(null);
      onClose();
    } else setFeedback({kind: 'error', text: favoriteListText(locale, 'saveFailed')});
    setBusy(false);
  };
  return <MotionModal visible={visible} transparent animationType={motionEnabled ? 'fade' : 'none'} onRequestClose={close}>
    <View style={styles.modalBackdrop}>
      <KeyboardAvoidingView pointerEvents="box-none" style={modalFrame.center} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View {...motionData({motionSurface: ''})} accessibilityViewIsModal style={[styles.modalPanel, {zIndex: 1}]}>
          <View style={styles.modalHeadingRow}>
            <Text style={styles.modalHeading}>{favoriteListText(locale, 'newList')}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={favoriteListText(locale, 'close')} onPress={close} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable>
          </View>
          {readBlocked ? <View style={styles.alertPanel}><Text style={styles.alertTitle}>{error === 'read' ? favoriteListText(locale, 'readFailed') : favoriteCopy(locale).loading}</Text><Text style={styles.alertText}>{error === 'read' ? favoriteListText(locale, 'readFailed') : favoriteListText(locale, 'emptyListsHint')}</Text>{error === 'read' ? <Pressable accessibilityRole="button" disabled={busy} onPress={() => void favorites.retry()} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>{favoriteListText(locale, 'retry')}</Text></Pressable> : null}</View> : <>
            <Text style={styles.fieldLabel}>{favoriteListText(locale, 'nameLabel')}</Text>
            <TextInput accessibilityLabel={favoriteListText(locale, 'nameLabel')} value={pending?.name ?? name} onChangeText={setName} editable={!pending && !busy && !saving} placeholder={favoriteListText(locale, 'namePlaceholder')} placeholderTextColor={colors.muted} maxLength={100} autoFocus style={styles.nameInput} />
            {failedWrite ? <Text style={styles.modalHint}>{favoriteListText(locale, 'saveFailed')}</Text> : null}
            <View testID="favorite-modal-actions" style={styles.modalActions}>
              <Pressable accessibilityRole="button" disabled={!((pending?.name ?? name).trim()) || busy || saving} onPress={failedWrite ? () => void retryPendingWrite() : () => void create()} style={[styles.primaryButton, styles.modalAction, (!((pending?.name ?? name).trim()) || busy || saving) && {opacity: 0.5}]}><Text style={styles.primaryButtonText}>{busy || saving ? favoriteListText(locale, 'saving') : pending ? favoriteListText(locale, 'retry') : favoriteListText(locale, 'createList')}</Text></Pressable>
              <Pressable accessibilityRole="button" disabled={busy} onPress={close} style={[styles.secondaryButton,styles.modalAction]}><Text style={styles.secondaryButtonText}>{favoriteListText(locale, 'cancel')}</Text></Pressable>
            </View>
            {feedback ? <Text accessibilityRole={feedback.kind === 'error' ? 'alert' : 'text'} style={feedback.kind === 'error' ? styles.errorText : styles.statusText}>{feedback.text}</Text> : null}
          </>}
        </View>
      </KeyboardAvoidingView>
      <Pressable accessible={false} focusable={false} accessibilityElementsHidden importantForAccessibility="no" tabIndex={-1} onPress={close} style={[StyleSheet.absoluteFill, {zIndex: 0}]} />
    </View>
  </MotionModal>;
}

export default function FavoritesScreen() {
  const app = useApp();
  const {width}=useViewport();
  const columns=width<=editorialLayout.phoneMax?2:width<1200?3:4;
  const grid={gridTemplateColumns:`repeat(${columns}, minmax(0, 1fr))`} as never;
  const {locale, unit} = app;
  const favorites = useFavorites();
  const {versionIds, unknownVersionIds, lists, hydrated, storageAvailable, error, retry} = favorites;
  const params = useLocalSearchParams<{listId?: string | string[]; tab?: string}>();
  const selectedListId = (Array.isArray(params.listId) ? params.listId[0] : params.listId) || null;
  const tab = selectedListId || params.tab === 'lists' ? 'lists' : 'favorites';
  const setTab = (value: 'favorites' | 'lists') => router.setParams({tab: value});
  const setSelectedListId = (value: string | null) => router.setParams({listId: value ?? ''});
  const [selectedListCache, setSelectedListCache] = useState<FavoriteList | null>(null);
  const [text, setText] = useState('');
  const [retrying, setRetrying] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const copy = favoriteCopy(locale);
  const selectedList = selectedListId ? lists.find((list) => list.id === selectedListId) ?? (selectedListCache?.id === selectedListId ? selectedListCache : undefined) : undefined;
  useEffect(() => {
    if (!selectedListId) return;
    const liveList = lists.find((list) => list.id === selectedListId);
    if (liveList) setSelectedListCache(liveList);
  }, [lists, selectedListId]);

  const favoriteGroups = useMemo(() => {
    const byCocktail = new Map<string, {cocktail: (typeof catalogue.cocktails)[number]; versions: (typeof catalogue.versions)[number][]}>();
    for (const id of versionIds) {
      const version = catalogue.versions.find((item) => item.id === id);
      const cocktail = version ? catalogue.cocktails.find((item) => item.id === version.cocktailId) : undefined;
      if (!version || !cocktail || !matchVersion(catalogue, version, {text, locale})) continue;
      const group = byCocktail.get(cocktail.id);
      if (group) group.versions.push(version);
      else byCocktail.set(cocktail.id, {cocktail, versions: [version]});
    }
    return [...byCocktail.values()];
  }, [locale, text, versionIds]);

  const retryStorage = async () => {
    if (retrying) return;
    setRetrying(true);
    await retry();
    setRetrying(false);
  };

  const selectList = (id: string) => {
    router.setParams({tab: 'lists', listId: id});
    setSelectedListCache(lists.find((list) => list.id === id) ?? null);
  };

  return <SafeAreaView style={screenStyles.screen} edges={[]}>
    <ScrollView contentContainerStyle={[screenStyles.page,{paddingHorizontal:width<=760?20:width<1200?32:64}]} keyboardShouldPersistTaps="handled">
      <View style={screenStyles.shell}>
        <Pressable accessibilityRole="link" onPress={() => router.replace('/discover' as never)} style={screenStyles.back}><Text style={screenStyles.link}>← {copy.browse}</Text></Pressable>
        <PageHeader latinTitle="Saved Glasses" localTitle={copy.title} locale={locale} subtitle={tab==='lists'?favoriteListText(locale,'listIntro'):copy.subtitle}/>
        <PageTabs
          items={[
            {key: 'favorites', label: favoriteListText(locale, 'favoritesTab') + (hydrated ? ` (${versionIds.length + unknownVersionIds.length})` : '')},
            {key: 'lists', label: favoriteListText(locale, 'listsTab') + (hydrated ? ` (${lists.length})` : '')},
          ] as const}
          selected={tab}
          onSelect={next => {
            if (next === 'lists') setTab(next);
            else {
              router.setParams({tab: 'favorites', listId: ''});
              setSelectedListCache(null);
            }
          }}
          style={screenStyles.tabSpacing}
        />
        {!storageAvailable && <View accessibilityRole="alert" style={styles.alertPanel}>
          <Text style={styles.alertTitle}>{persistenceText(locale, error === 'read' ? 'readTitle' : 'writeTitle')}</Text>
          <Text style={styles.alertText}>{persistenceText(locale, error === 'read' ? 'favoritesRead' : 'favoritesWrite')}</Text>
          <Pressable accessibilityRole="button" disabled={retrying} onPress={() => void retryStorage()} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>{retrying ? favoriteListText(locale, 'saving') : favoriteListText(locale, 'retry')}</Text></Pressable>
        </View>}
        {!hydrated ? <Text style={screenStyles.subtitle}>{copy.loading}</Text> : tab === 'favorites' ? <View>
          {unknownVersionIds.length ? <View accessibilityRole="alert" style={styles.alertPanel}><Text style={styles.alertTitle}>{favoriteListText(locale, 'oldFavorites')} ({unknownVersionIds.length})</Text><Text style={styles.alertText}>{favoriteListText(locale, 'oldFavoritesDetail')}</Text></View> : null}
          <TextInput accessibilityLabel={copy.search} placeholder={copy.search} placeholderTextColor={colors.muted} value={text} onChangeText={setText} autoCorrect={false} autoCapitalize="none" style={styles.search} />
          {!favoriteGroups.length && versionIds.length === 0 && unknownVersionIds.length === 0 ? <View style={styles.emptyPanel}><Text style={styles.emptyTitle}>{copy.empty}</Text><Text style={styles.emptyHint}>{copy.emptyHint}</Text><Pressable accessibilityRole="link" onPress={() => router.push('/discover' as never)} style={[styles.primaryButton, {alignSelf: 'flex-start', marginTop: 18}]}><Text style={styles.primaryButtonText}>{copy.browse} ↗</Text></Pressable></View> : null}
          {!favoriteGroups.length && (versionIds.length > 0 || unknownVersionIds.length > 0) ? <Text style={styles.emptyHint}>{copy.noMatch}</Text> : null}
          <View style={[screenStyles.grid,grid]}>{favoriteGroups.map(({cocktail, versions}) => <DrinkCard key={cocktail.id}
            style={screenStyles.favoriteCard} photo={<PhotoFrame asset={media[cocktail.id]} locale={locale} thumbnail borderRadius={0}/>}>
            <DrinkName style={screenStyles.cardTitle} cocktail={cocktail} locale={locale}/>
            <View style={screenStyles.versionStack}>{versions.map((version) => <View key={version.id} style={screenStyles.versionRow}>
              <View style={screenStyles.versionText}><Text style={screenStyles.versionTitle} numberOfLines={1}>{plainVersionLabel(version.id, locale)}</Text></View>
              <View style={screenStyles.versionActions}><Pressable accessibilityRole="link" accessibilityLabel={`${localize(cocktail.name, locale)}. ${plainVersionLabel(version.id, locale)}. ${t(locale, 'viewRecipe')}`} onPress={() => router.push({pathname: '/cocktails/[id]', params: {id: cocktail.id, version: version.id, from: 'favorites'}} as never)} style={styles.quietButton}><Text style={styles.quietButtonText}>{t(locale, 'viewRecipe')} ↗</Text></Pressable><FavoriteButton versionId={version.id} locale={locale} compact /></View>
            </View>)}</View>
          </DrinkCard>)}</View>
        </View> : selectedList ? <FavoriteListDetail list={selectedList} locale={locale} unit={unit} onBack={() => {setSelectedListId(null); setSelectedListCache(null);}} onDeleted={() => {setSelectedListId(null); setSelectedListCache(null);}} /> : <View>
          <View style={styles.toolbarRow}><View style={{flex: 1}} /><Pressable accessibilityRole="button" onPress={() => setCreateOpen(true)} style={styles.primaryButton}><Text style={styles.primaryButtonText}>{favoriteListText(locale, 'newList')}</Text></Pressable></View>
          {!lists.length ? <View style={styles.emptyPanel}><Text style={styles.emptyTitle}>{favoriteListText(locale, 'emptyLists')}</Text><Text style={styles.emptyHint}>{favoriteListText(locale, 'emptyListsHint')}</Text></View> : <View style={[screenStyles.grid,grid]}>{lists.map((list) => <Pressable key={list.id} accessibilityRole="button" onPress={() => selectList(list.id)} style={({pressed}) => [styles.listCard, pressed && styles.listCardPress]}><FavoriteListCover list={list}/><Text style={styles.listName}>{list.name}</Text><Text style={styles.listMeta}>{countDrinks(list)} {favoriteListText(locale, 'drinkCount')} · {list.items.length} {favoriteListText(locale, 'versionCount')}</Text><Text style={styles.listArrow}>→</Text></Pressable>)}</View>}
        </View>}
      </View>
    </ScrollView>
    <CreateListModal locale={locale} visible={createOpen} favorites={favorites} onClose={() => setCreateOpen(false)} onCreated={selectList} />
  </SafeAreaView>;
}

const screenStyles = StyleSheet.create({
  tabSpacing:{marginBottom:24},
  screen:{flex:1,backgroundColor:'transparent'},page:{minHeight:'100%',paddingBottom:70},
  shell:{width:'100%',maxWidth:1312,alignSelf:'center'},back:{minHeight:44,justifyContent:'center',alignSelf:'flex-start'},
  link:{color:colors.accent,fontSize:editorialType.control},
  subtitle:{color:colors.secondary,fontSize:editorialType.body,lineHeight:23,marginTop:8},
  grid:{display:'grid',columnGap:16,rowGap:28,alignItems:'start'} as never,
  favoriteCard:{borderBottomWidth:1,borderColor:colors.border},
  cardTitle:{fontFamily:serif,color:colors.text,fontSize:23,lineHeight:29},
  versionStack:{gap:0},versionRow:{borderTopWidth:1,borderTopColor:colors.border,paddingTop:9,gap:4},
  versionText:{minWidth:0},versionTitle:{color:colors.text,fontSize:editorialType.dataLabel,lineHeight:20},
  versionActions:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'},
});

const modalFrame = StyleSheet.create({center: {flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center', zIndex: 1, position: 'relative'}});
