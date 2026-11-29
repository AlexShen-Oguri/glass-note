import {PageHeader} from '../navigation/Heading';
import {DrinkName} from '../names/OriginalName';
import React, {useMemo, useState} from 'react';
import {FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {router} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import {catalogue} from '../../content/catalogue';
import {INGREDIENT_GROUPS, filterIngredientEntries, pantryMatches, type IngredientGroup, type PantryMatch} from '../../domain/ingredients';
import {canonicalIngredientEntries,canonicalIngredientId,canonicalMemberIds,canonicalOwned} from '../../domain/ingredients/canonical';
import {materialDisplayName} from './materialDisplay';
import {materialText} from '../../i18n/materials';
import {lib} from '../../i18n/library';
import {guideText, ingredientUseNote} from '../../i18n/ingredientGuide';
import {t} from '../../i18n/ui';
import {useApp} from '../../platform/AppProvider';
import {usePantry} from '../../platform/PantryProvider';
import {useBottles} from '../../platform/BottleProvider';
import {mergeOwnedPantry} from '../../domain/ingredients/presence';
import {media} from '../../media';
import {colors, editorialType, radii} from '../../theme/tokens';
import {PhotoFrame, serif, useViewport} from '../discovery/components';
import {IngredientPicture} from './IngredientPicture';
import {LibraryLinks} from '../navigation/LibraryLinks';
import {bottles} from '../../content/bottles';
import {labText} from '../../i18n/lab';
import {persistenceText} from '../../i18n/local-persistence';
import {Fold, Panel} from '../workspace/ui';
import {Chip} from '../workspace/controls';
import {Statistic} from '../workspace/editorial';
import {ProfessionalLinks} from '../navigation/ProfessionalLinks';

const entries = canonicalIngredientEntries(catalogue);
const availableGroups = INGREDIENT_GROUPS.filter(group=>entries.some(entry=>entry.group===group));
type Shelf = 'ready' | 'one' | 'two' | 'check' | 'preparationCheck';
const shelfFor = (match: PantryMatch): Shelf => match.missingIngredientIds.length === 2 ? 'two' : match.missingIngredientIds.length === 1 ? 'one' : match.preparationNeedsReview ? 'preparationCheck' : match.unconfirmedBrands.length ? 'check' : 'ready';

export default function LibraryScreen({mode = 'library', ingredientId}: {mode?: 'library' | 'pantry'; ingredientId?: string}) {
  const app = useApp();
  const {locale} = app;
  const {pantry, hydrated, storageAvailable, error, toggleCanonicalIngredient:toggleIngredient, toggleBrand, retry} = usePantry();
  const bottleStore=useBottles();
  const ownedBottles=useMemo(()=>bottles.filter(item=>bottleStore.ids.includes(item.id)),[bottleStore.ids]);
  const mergedPantry=useMemo(()=>mergeOwnedPantry(pantry,ownedBottles),[pantry,ownedBottles]);
  const ownershipReady=hydrated&&bottleStore.hydrated&&error!=='read'&&bottleStore.error!=='read';
  const {width} = useViewport();
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState<IngredientGroup>();
  const [shelf, setShelf] = useState<Shelf | 'all'>('all');
  const [limit, setLimit] = useState(24);
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [onlyLinked, setOnlyLinked] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const entry = entries.find(e => e.ingredient.id === canonicalIngredientId(catalogue,ingredientId??''));
  const filtered = useMemo(() => {
    const result = filterIngredientEntries(entries, catalogue, search, locale, group).filter(e => (!onlyOwned || ownershipReady&&canonicalOwned(catalogue,mergedPantry,e.ingredient.id)) && (!onlyLinked || e.cocktailIds.length > 0));
    // Start with familiar bar materials; the full independent directory remains searchable.
    return search.trim() ? result : result.sort((a,b) => b.cocktailIds.length-a.cocktailIds.length);
  }, [search,locale,group,onlyOwned,onlyLinked,mergedPantry,ownershipReady]);
  const matches = useMemo(() => ownershipReady?pantryMatches(catalogue, mergedPantry):[], [mergedPantry,ownershipReady]);
  const visibleMatches = matches.filter(m => shelf === 'all' || shelfFor(m) === shelf);
  const name = (id: string) => materialDisplayName(id,locale);
  const owned = (id: string) => ownershipReady&&canonicalOwned(catalogue,mergedPantry,id);
  const derivedOnly=(id:string)=>owned(id)&&!canonicalOwned(catalogue,pantry,id);
  const toggleOwnership=(id:string)=>{if(derivedOnly(id))router.push({pathname:'/bottles' as never,params:{concept:id}});else toggleIngredient(id);};
  const ingredientPath = (id: string) => router.push({pathname: '/ingredients/[id]', params: {id}} as never);
  const detail = Boolean(ingredientId);
  const pageTitle = entry?.ingredient.name[locale] ?? lib(locale,mode);
  const latinTitle = entry?.ingredient.name.en ?? (mode==='library'?'Ingredient Library':'My Cabinet');
  const columns = width >= 980 ? 3 : width >= 650 ? 2 : 1;
  const openRecipe = (cocktailId: string, versionId: string) => router.push({pathname:'/cocktails/[id]',params:{id:cocktailId,version:versionId,from:'ingredients'}} as never);
  const retryStorage = async () => {
    if (retrying) return;
    setRetrying(true);
    try { await retry();if(bottleStore.error==='read')await bottleStore.load();else if(bottleStore.error==='write')await bottleStore.retrySave(); } finally { setRetrying(false); }
  };

  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.container}>
        <View style={styles.navigation}>
          <Pressable accessibilityRole="link" onPress={() => router.push('/discover' as never)} style={styles.nav}><Text style={styles.subtle}>← {lib(locale,'browse')}</Text></Pressable>
          <Pressable accessibilityRole="link" onPress={() => router.push((mode === 'pantry' ? '/ingredients' : '/pantry') as never)} style={styles.destination}><Text style={styles.destinationText}>{lib(locale,mode === 'pantry' ? 'library' : 'pantry')} · {mode === 'pantry' ? entries.length : ownershipReady ? entries.filter(item=>owned(item.ingredient.id)).length : '—'} ↗</Text></Pressable>
        </View>
        {mode==='library'&&<ProfessionalLinks locale={locale} variant="nav" selected="ingredients" includeIngredients/>}
        {detail&&<Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/ingredients' as never)} style={styles.nav}><Text style={styles.subtle}>← {lib(locale,'back')}</Text></Pressable>}
        <PageHeader latinTitle={latinTitle} localTitle={pageTitle} locale={locale} compact subtitle={
          detail ? entry&&lib(locale,entry.group) : mode==='library' ? guideText(locale,'intro') : lib(locale,'intro')
        }/>
        {(!storageAvailable||bottleStore.error==='read'||bottleStore.error==='write') && <View accessibilityRole="alert" style={styles.warningPanel}>
          <Text style={styles.warningTitle}>{persistenceText(locale, error === 'read'||bottleStore.error==='read' ? 'readTitle' : 'writeTitle')}</Text>
          <Text style={styles.warning}>{persistenceText(locale, error === 'read'||bottleStore.error==='read' ? 'pantryRead' : 'pantryWrite')}</Text>
          <Pressable accessibilityRole="button" disabled={retrying} onPress={() => void retryStorage()} style={styles.retry}><Text style={styles.retryText}>{persistenceText(locale, retrying ? 'retrying' : 'retry')}</Text></Pressable>
        </View>}
        {detail && entry ? <>
          {entry.ingredient.guide?.nameOrigin?.[locale] === 'fallback' && <Text style={styles.note}>{guideText(locale,'fallback')}</Text>}
          {entry.ingredient.guide?.nameOrigin?.[locale] === 'draft' && <Text style={styles.note}>{guideText(locale,'draft')}</Text>}
          <Pressable accessibilityRole={derivedOnly(entry.ingredient.id)?"link":"checkbox"} accessibilityState={derivedOnly(entry.ingredient.id)?undefined:{checked:owned(entry.ingredient.id)}} disabled={!ownershipReady||!storageAvailable} onPress={() => toggleOwnership(entry.ingredient.id)} style={[styles.primary,owned(entry.ingredient.id)&&styles.ownedButton]}><Text style={[styles.primaryText, owned(entry.ingredient.id) && styles.ownedText]}>{owned(entry.ingredient.id) ? '✓ ' : '+ '}{lib(locale,owned(entry.ingredient.id)?'owned':'add')}</Text></Pressable>
          <View style={styles.guidePanel}><View style={styles.detailGuide}>
            <IngredientPicture ingredient={entry.ingredient} size={width < 500 ? 76 : 96}/>
            <Text accessibilityRole="header" style={[styles.sectionTitle,styles.flex]}>{guideText(locale,'guide')}</Text>
          </View><Text style={styles.body}>{ingredientUseNote(entry.ingredient,locale)}</Text><Text style={styles.note}>{materialText(locale,'matching')}</Text></View>
          <View style={styles.section}><Text style={styles.sectionTitle}>{guideText(locale,'identity')}</Text>
            <Text style={styles.note}>{guideText(locale,'original')}</Text><Text style={styles.body}>{entry.ingredient.guide?.source?.canonicalName ?? entry.ingredient.name.en}</Text>
            {Boolean(entry.ingredient.guide?.parents.length) && <><Text style={styles.note}>{guideText(locale,'parent')}</Text><Text style={styles.body}>{entry.ingredient.guide!.parents.join(' · ')}</Text></>}
            {Boolean(entry.ingredient.guide?.aliases.length) && <><Text style={styles.note}>{guideText(locale,'aliases')}</Text><Text style={styles.body}>{entry.ingredient.guide!.aliases.slice(0,18).join(' · ')}</Text></>}
          </View>
          {entry.brandIds.length > 0 && <View style={styles.section}>
            {bottles.some(b=>b.ingredientIds.some(id=>canonicalMemberIds(catalogue,entry.ingredient.id).includes(id)))&&<Pressable accessibilityRole="link" onPress={()=>router.push({pathname:'/bottles' as never,params:{concept:entry.ingredient.id}})} style={styles.destination}><Text style={styles.destinationText}>{labText(locale,'bottles')} · {bottles.filter(b=>b.ingredientIds.some(id=>canonicalMemberIds(catalogue,entry.ingredient.id).includes(id))).length} ↗</Text></Pressable>}
            <Fold title={`${lib(locale,'brands')} · ${entry.brandIds.length}`}><Text style={styles.note}>{lib(locale,'brandHint')}</Text>
            <View style={styles.chips}>{entry.brandIds.map(id => {
              const brand = catalogue.brands.find(b => b.id === id);
              const selected = pantry.brandsByIngredient[entry.ingredient.id]?.includes(id) ?? false;
              return brand ? (entry.memberIds?.length??1)>1
                ? <Pressable key={id} accessibilityRole="link" onPress={()=>router.push({pathname:'/bottles' as never,params:{concept:entry.ingredient.id,brand:id}})} style={styles.chip}><Text style={styles.chipText}>{brand.name} ↗</Text></Pressable>
                : <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{checked:selected}} onPress={() => toggleBrand(entry.ingredient.id,id)} style={[styles.chip,selected&&styles.chipActive]}><Text style={styles.chipText}>{selected ? '✓ ' : '+ '}{brand.name}</Text></Pressable> : null;
            })}</View></Fold>
          </View>}
          <View style={styles.section}><Text accessibilityRole="header" style={styles.sectionTitle}>{lib(locale,'usedIn')} · {entry.cocktailIds.length}</Text>
            {!entry.cocktailIds.length && <Text style={styles.body}>{guideText(locale,'noRecipes')}</Text>}
            {entry.cocktailIds.map(id => {
              const cocktail = catalogue.cocktails.find(c => c.id === id)!;
              const version = entry.versions.find(v => v.id === cocktail.defaultVersionId) ?? entry.versions.find(v => v.cocktailId === id)!;
              return <Pressable key={id} accessibilityRole="button" onPress={() => openRecipe(id,version.id)} style={styles.recipeRow}><View style={styles.flex}><DrinkName style={styles.rowName} cocktail={cocktail} locale={locale}/></View><Text style={styles.link}>↗</Text></Pressable>;
            })}
          </View>
        </> : detail ? <Panel><Text style={styles.empty}>{lib(locale,'noResults')}</Text></Panel> : <>
          {mode === 'library' ? <>
            <TextInput value={search} onChangeText={v => {setSearch(v);setLimit(24);}} placeholder={lib(locale,'search')} accessibilityLabel={lib(locale,'search')} placeholderTextColor={colors.muted} style={styles.search} clearButtonMode="while-editing" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
              <Chip label={lib(locale,'all')} selected={!group} onPress={() => {setGroup(undefined);setLimit(24);}}/>
              {availableGroups.map(value => <Chip key={value} label={lib(locale,value)} selected={group===value} onPress={() => {setGroup(value);setLimit(24);}}/>)}
            </ScrollView>
            <View style={styles.listMeta}><View style={styles.tally} accessibilityLiveRegion="polite"><Statistic value={filtered.length} valueStyle={styles.resultCount}/><Text style={styles.note}>/ {entries.length}</Text></View><View style={styles.chips}><Pressable accessibilityRole="checkbox" accessibilityState={{checked:onlyLinked}} onPress={() => {setOnlyLinked(!onlyLinked);setLimit(24);}} style={[styles.chip,onlyLinked&&styles.chipActive]}><Text style={styles.chipText}>{onlyLinked ? '✓ ' : ''}{guideText(locale,'barOnly')}</Text></Pressable><Pressable accessibilityRole="checkbox" accessibilityState={{checked:onlyOwned}} onPress={() => {setOnlyOwned(!onlyOwned);setLimit(24);}} style={[styles.chip,onlyOwned&&styles.chipActive]}><Text style={styles.chipText}>{onlyOwned ? '✓ ' : ''}{lib(locale,'owned')}</Text></Pressable></View></View>
            <View style={styles.grid}>{filtered.slice(0,limit).map(e => <View key={e.ingredient.id} style={[styles.ingredient,{width:columns===3?'32%':columns===2?'49%':'100%'}]}>
              <Pressable accessibilityRole="button" onPress={() => ingredientPath(e.ingredient.id)} style={styles.ingredientInfo}><IngredientPicture ingredient={e.ingredient}/><View style={styles.flex}><Text style={styles.rowMeta}>{lib(locale,e.group)}</Text><Text style={styles.rowName}>{e.ingredient.name[locale]}</Text><Text style={styles.rowMeta}>{e.cocktailIds.length ? `${guideText(locale,'barOnly')} · ${e.cocktailIds.length}` : guideText(locale,'learn')} ↗</Text></View></Pressable>
              <Pressable accessibilityRole={derivedOnly(e.ingredient.id)?"link":"checkbox"} accessibilityLabel={`${lib(locale,owned(e.ingredient.id)?'owned':'add')}: ${e.ingredient.name[locale]}`} accessibilityState={derivedOnly(e.ingredient.id)?undefined:{checked:owned(e.ingredient.id)}} disabled={!ownershipReady||!storageAvailable} onPress={() => toggleOwnership(e.ingredient.id)} style={[styles.addButton,owned(e.ingredient.id)&&styles.added]}><Text style={styles.addText}>{owned(e.ingredient.id)?'✓':'+'}</Text></Pressable>
            </View>)}</View>
            {!filtered.length&&<Panel><Text style={styles.empty}>{lib(locale,'noResults')}</Text></Panel>}
            {filtered.length>limit&&<Pressable accessibilityRole="button" onPress={() => setLimit(limit+24)} style={styles.more}><Text style={styles.link}>{lib(locale,'more')} ↓</Text></Pressable>}
          </> : !hydrated ? storageAvailable ? <Text style={styles.note}>{persistenceText(locale,'pantryLoading')}</Text> : null : <>
            <Text style={styles.note}>{pantry.ingredientIds.length} · {lib(locale,'owned')}</Text>
            <Pressable accessibilityRole="link" onPress={() => router.push('/ingredients' as never)} style={styles.primary}><Text style={styles.primaryText}>{lib(locale,'manage')} ↗</Text></Pressable>
            {pantry.ingredientIds.length ? <>
              <FlatList horizontal data={pantry.ingredientIds} keyExtractor={id=>id} initialNumToRender={12} maxToRenderPerBatch={12} windowSize={3} style={styles.ownedStrip} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} renderItem={({item:id})=><Pressable accessibilityRole="button" onPress={() => ingredientPath(id)} style={styles.ownedTile}><IngredientPicture ingredient={entries.find(e=>e.ingredient.id===id)!.ingredient} size={44}/><Text style={styles.chipText}>{name(id)} ↗</Text></Pressable>}/>
              <Text style={styles.note}>{materialText(locale,'matching')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>{(['all','ready','one','two','check','preparationCheck'] as const).map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{selected:shelf===value}} onPress={() => {setShelf(value);setLimit(24);}} style={[styles.chip,shelf===value&&styles.chipActive]}><Text style={styles.chipText}>{lib(locale,value)} · {matches.filter(m=>value==='all'||shelfFor(m)===value).length}</Text></Pressable>)}</ScrollView>
              <View style={styles.grid}>{visibleMatches.slice(0,limit).map(m => {
                const cocktail=catalogue.cocktails.find(c=>c.id===m.cocktailId)!;
                return <Pressable key={m.cocktailId} accessibilityRole="button" onPress={() => openRecipe(m.cocktailId,m.versionId)} style={[styles.cocktailCard,{width:columns===3?'32%':columns===2?'49%':'100%'}]}>
                  <PhotoFrame asset={media[m.cocktailId]} locale={locale} thumbnail borderRadius={15}/>
                  <View style={styles.cardCopy}><Text style={styles.eyebrow}>{lib(locale,shelfFor(m))}</Text><DrinkName style={styles.rowName} cocktail={cocktail} locale={locale}/>
                    {m.missingIngredientIds.length>0&&<Text style={styles.missing}>{lib(locale,'missing')}: {m.missingIngredientIds.map(name).join(' · ')}</Text>}
                    {m.unconfirmedBrands.length>0&&<Text style={styles.missing}>{lib(locale,'check')}: {m.unconfirmedBrands.map(b=>catalogue.brands.find(x=>x.id===b.brandId)?.name??b.brandId).join(' · ')}</Text>}
                    {m.preparationNeedsReview&&<Text style={styles.missing}>{lib(locale,'preparationHint')}</Text>}
                    {m.preparationStatus==='unreviewed'&&<Text style={styles.note}>{lib(locale,'unaudited')}</Text>}
                    {m.optionalMissingIngredientIds.length>0&&<Text style={styles.note}>{lib(locale,'optional')}: {m.optionalMissingIngredientIds.map(name).join(' · ')}</Text>}
                    <Text style={styles.link}>{t(locale,'viewRecipe')} ↗</Text>
                  </View>
                </Pressable>;
              })}</View>
              {!visibleMatches.length&&<Text style={styles.empty}>{lib(locale,'noResults')}</Text>}
              {visibleMatches.length>limit&&<Pressable accessibilityRole="button" onPress={()=>setLimit(limit+24)} style={styles.more}><Text style={styles.link}>{lib(locale,'more')} ↓</Text></Pressable>}
            </> : <View style={styles.emptyPanel}><Text style={styles.emptyMark}>＋</Text><Text style={styles.subtitle}>{lib(locale,'empty')}</Text></View>}
          </>}
        </>}
        {hydrated&&<Text style={styles.storage}>{lib(locale,storageAvailable?'saved':'unsaved')}</Text>}
        <LibraryLinks locale={locale} pantryCount={pantry.ingredientIds.length}/>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles=StyleSheet.create({
  ownedStrip:{height:106,flexGrow:0},
  screen:{flex:1,backgroundColor:'transparent'},scroll:{paddingHorizontal:22,paddingBottom:48},container:{width:'100%',maxWidth:1280,alignSelf:'center'},
  navigation:{flexDirection:'row',justifyContent:'space-between',flexWrap:'wrap',gap:8,marginVertical:20},nav:{minHeight:44,justifyContent:'center'},subtle:{color:colors.secondary,fontSize:editorialType.control},link:{color:colors.accent,fontSize:editorialType.control,lineHeight:20},
  destination:{minHeight:46,justifyContent:'center',paddingHorizontal:18,borderRadius:radii.pill,backgroundColor:colors.background,borderWidth:1,borderColor:colors.controlBorder,alignSelf:'flex-start'},destinationText:{fontSize:editorialType.control,fontWeight:'600',color:colors.accent},
  detailGuide:{flexDirection:'row',alignItems:'center',gap:18},guidePanel:{backgroundColor:'transparent',borderTopWidth:1,borderBottomWidth:1,borderColor:colors.border,paddingVertical:18,marginTop:18,gap:12},body:{fontSize:15,lineHeight:26,color:colors.secondary,marginBottom:12},tally:{flexDirection:'row',alignItems:'baseline',gap:8},resultCount:{fontSize:42,lineHeight:48},ownedTile:{flexDirection:'row',gap:10,alignItems:'center',padding:10,paddingRight:16,borderWidth:1,borderColor:colors.border,borderRadius:18},
  rowMeta:{color:colors.muted,fontSize:editorialType.control,lineHeight:21},
  eyebrow:{fontSize:editorialType.metadata,letterSpacing:0.65,color:colors.muted,marginBottom:4},subtitle:{fontSize:16,lineHeight:26,color:colors.secondary,marginBottom:20},note:{fontSize:editorialType.metadata,lineHeight:21,color:colors.muted},
  primary:{alignSelf:'flex-start',minHeight:44,borderWidth:1,borderColor:colors.accent,backgroundColor:colors.accent,paddingVertical:10,paddingHorizontal:22,borderRadius:radii.pill,marginVertical:12},ownedButton:{backgroundColor:colors.accentSoft},ownedText:{color:colors.accent},primaryText:{fontSize:editorialType.control,color:colors.onAccent,fontWeight:'600'},
  search:{minHeight:50,borderBottomWidth:1,borderColor:colors.controlBorder,fontSize:16,color:colors.text,backgroundColor:colors.background,marginTop:14},
  filters:{gap:8,paddingVertical:18},chips:{flexDirection:'row',flexWrap:'wrap',gap:9,marginTop:15},chip:{minHeight:44,paddingHorizontal:15,paddingVertical:12,borderWidth:1,borderColor:colors.controlBorder,borderRadius:radii.pill,justifyContent:'center'},chipActive:{backgroundColor:colors.raised,borderColor:colors.accent},chipText:{fontSize:editorialType.control,color:colors.text},
  listMeta:{flexDirection:'row',flexWrap:'wrap',gap:10,justifyContent:'space-between',alignItems:'center',marginBottom:18},grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:12},
  ingredient:{minHeight:113,flexDirection:'row',borderBottomWidth:1,borderColor:colors.border,alignItems:'center'},ingredientInfo:{flex:1,minWidth:0,paddingVertical:13,flexDirection:'row',gap:14,alignItems:'center'},rowName:{color:colors.text,fontSize:18,lineHeight:26,fontFamily:serif,marginBottom:4},
  addButton:{width:44,height:44,borderRadius:22,borderWidth:1,borderColor:colors.controlBorder,justifyContent:'center',alignItems:'center',marginLeft:9},added:{backgroundColor:colors.accentSoft,borderColor:colors.accent},addText:{fontSize:22,color:colors.accent},
  more:{alignSelf:'center',padding:20,marginTop:16},section:{marginTop:30},sectionTitle:{fontFamily:serif,fontSize:23,lineHeight:32,color:colors.text,marginBottom:12},recipeRow:{paddingVertical:18,borderBottomWidth:1,borderBottomColor:colors.border,flexDirection:'row',alignItems:'center',gap:15},flex:{flex:1,minWidth:0},source:{paddingVertical:12},
  cocktailCard:{borderBottomWidth:1,borderColor:colors.border,borderRadius:0,overflow:'hidden',backgroundColor:'transparent'},cardCopy:{padding:17,gap:6},missing:{fontSize:13,lineHeight:21,color:colors.accent},empty:{color:colors.secondary,fontSize:14,lineHeight:24,paddingVertical:35},emptyPanel:{paddingVertical:35,maxWidth:500},emptyMark:{fontSize:44,color:colors.accent,marginBottom:20},storage:{fontSize:editorialType.metadata,color:colors.muted,lineHeight:18,marginTop:32},
  warningPanel:{borderWidth:1,borderColor:colors.border,backgroundColor:colors.panel,padding:18,marginVertical:16},warningTitle:{color:colors.text,fontSize:16,fontWeight:'700'},warning:{color:colors.accent,fontSize:13,lineHeight:20,marginTop:7},retry:{alignSelf:'flex-start',minHeight:44,justifyContent:'center',paddingHorizontal:18,borderRadius:radii.pill,borderWidth:1,borderColor:colors.controlBorder,marginTop:14},retryText:{color:colors.accent,fontSize:editorialType.control,fontWeight:'700'},
});
