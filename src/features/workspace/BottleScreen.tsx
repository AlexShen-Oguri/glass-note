import React,{useState,useMemo} from 'react';
import {Pressable,ScrollView,StyleSheet,Text,useWindowDimensions,View} from 'react-native';
import {router,useLocalSearchParams} from 'expo-router';
import {bottles} from '../../content/bottles';
import {catalogue} from '../../content/catalogue';
import {canonicalIngredientId} from '../../domain/ingredients/canonical';
import {materialDisplayName} from '../ingredients/materialDisplay';
import {ginComparisonExample} from '../../content/gin-comparison-example';
import type {Bottle,BottleFamily} from '../../domain/bottles/types';
import {bottleDisplayName,bottleSearchNames} from '../../domain/bottles/format';
import {normalizeSearchText,scoreTextSearch} from '../../domain/search';
import type {Locale} from '../../domain/contracts';
import {useApp} from '../../platform/AppProvider';
import {useLab} from '../../platform/LabProvider';
import {useBottles} from '../../platform/BottleProvider';
import {labText} from '../../i18n/lab';
import {bottleControlsText} from '../../i18n/bottle-controls';
import {comparisonEvidenceText} from '../../i18n/comparison-evidence';
import {workText,type WorkspaceKey} from '../../i18n/workspace';
import {t} from '../../i18n/ui';
import {bottleFamilyName as familyName,bottleProfileLabel} from '../../i18n/bottle-categories';
import {colors,editorialType,radii} from '../../theme/tokens';
import {Chip} from './controls';
import {Statistic} from './editorial';
import {Action,Field,Panel,Workspace,ws} from './ui';
import {BottlePhoto,BottlePhotoSource} from './BottlePhoto';
import {BottleComparisonLab} from './comparison/BottleComparisonLab';
import {BottleComparisonTable} from './comparison/BottleComparisonTable';

export default function BottleScreen() {
  const {locale,unit}=useApp();const w=(key:WorkspaceKey)=>workText(locale,key);const lab=useLab();const owned=useBottles();
  const params=useLocalSearchParams<{ingredient?:string;concept?:string;brand?:string}>();
  const p=(key:Parameters<typeof bottleControlsText>[1],values?:Record<string,string|number>)=>bottleControlsText(locale,key,values);
  const [search,setSearch]=useState('');const [family,setFamily]=useState<BottleFamily|'all'>('all');const [mine,setMine]=useState(false);const [limit,setLimit]=useState(24);const [compare,setCompare]=useState<string[]>([]);const [view,setView]=useState<'browse'|'select'|'compare'>('browse');const [openBottle,setOpenBottle]=useState('');const [error,setError]=useState('');
  const ingredient=catalogue.ingredients.find(i=>i.id===params.ingredient);
  const conceptId=params.concept&&catalogue.ingredients.some(i=>i.id===params.concept)?canonicalIngredientId(catalogue,params.concept):undefined;
  const brand=catalogue.brands.find(item=>item.id===params.brand);
  const families=[...new Set(bottles.map(b=>b.family))];
  const tokens=normalizeSearchText(search).split(' ').filter(Boolean);
  const visible=useMemo(()=>bottles.filter(b=>(!ingredient||b.ingredientIds.includes(ingredient.id))&&(!conceptId||b.ingredientIds.some(id=>canonicalIngredientId(catalogue,id)===conceptId))&&(!brand||b.brandId===brand.id)&&(family==='all'||b.family===family)&&(!mine||owned.ids.includes(b.id)))
    .map(b=>({b,score:tokens.length?Math.max(scoreTextSearch(search,bottleSearchNames(b))*2,scoreTextSearch(search,[...b.flavours,...Object.values(b.profile)])):1}))
    .filter(r=>r.score>0).sort((a,b)=>b.score-a.score).map(r=>r.b),[search,family,mine,owned.ids,ingredient,conceptId,brand]);
  const selected=compare.map(id=>bottles.find(b=>b.id===id)!).filter(Boolean);
  const comparisonLocked=lab.saving||lab.error==='write';
  const toggleCompare=(id:string)=>setCompare(ids=>{
    if(ids.includes(id))return ids.filter(value=>value!==id);
    const bottle=bottles.find(item=>item.id===id);
    const first=bottles.find(item=>item.id===ids[0]);
    return bottle&&ids.length<3&&(!first||first.family===bottle.family)?[...ids,id]:ids;
  });
  const clearComparison=()=>{if(comparisonLocked)return;setCompare([]);setView('select');};
  const cancelComparison=()=>{if(comparisonLocked)return;setCompare([]);setView('browse');};
  const leaveFocusedComparison=(next:'browse'|'select')=>{if(comparisonLocked)return;setView(next);};
  const removeFromFocusedComparison=(id:string)=>{if(comparisonLocked)return;toggleCompare(id);if(selected.length<=2)setView('select');};
  const openGinExample=()=>{if(comparisonLocked)return;setCompare(ginComparisonExample.bottles.map(record=>record.bottleId));setView('compare');};
  const trial=(b:Bottle)=>{try{const id=lab.createProject({name:bottleDisplayName(b),goal:w('trialGoal')});const p=lab.getSnapshot().projects.find(p=>p.id===id)!;lab.updateVersion(id,p.versions[0]!.id,{ingredients:[{id:`bottle-${b.id}`,name:catalogue.ingredients.find(i=>i.id===b.ingredientIds[0])?.name[locale]??b.name,amount:'',unit:'ml',ingredientId:b.ingredientIds[0],bottleId:b.id,bottleName:bottleDisplayName(b)}],notes:''});router.push({pathname:'/lab' as never,params:{project:id}});}catch{setError(labText(locale,'failed'));}};
  return <Workspace section="bottles" latinTitle={view==='compare'?'Bottle Comparison':'Bottle Library'}
    title={view==='compare'?w('compare'):labText(locale,'bottles')} subtitle={view==='compare'?w('compareHint'):w('bottleIntro')}>
    {lab.error&&!lab.hydrated&&<Panel><Text accessibilityRole="alert" style={ws.error}>{labText(locale,'storageError')}</Text><Action label={labText(locale,'retry')} onPress={()=>void lab.load()}/></Panel>}
    {view!=='compare'&&<>
    <View style={ws.summary}>
      <Statistic value={bottles.length} label={w('products')} valueStyle={ws.statisticValue}/>
      <Statistic value={catalogue.brands.length} label={t(locale,'brand')} valueStyle={ws.statisticValue}/>
    </View>
    <Field label={w('search')} placeholder={p('searchPlaceholder')} value={search} onChange={value=>{setSearch(value);setLimit(24);}}/>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{flexGrow:0}} contentContainerStyle={{gap:8,paddingBottom:8}}><Chip label={w('all')} selected={family==='all'&&!mine} onPress={()=>{setFamily('all');setMine(false);setLimit(24);}}/>{families.map(f=><Chip key={f} label={familyName(f,locale)} selected={family===f} onPress={()=>{setFamily(family===f?'all':f);setLimit(24);}}/>)}</ScrollView>
    <View style={ws.row}><Action label={w('owned')+` · ${owned.ids.length}`} selected={mine} onPress={()=>{setMine(!mine);setLimit(24);}}/>{ingredient&&<Action label={ingredient.name[locale]+' ×'} selected onPress={()=>router.replace('/bottles' as never)}/>}{conceptId&&<Action label={materialDisplayName(conceptId,locale)+' ×'} selected onPress={()=>router.replace('/bottles' as never)}/>} {brand&&<Action label={brand.name+' ×'} selected onPress={()=>router.replace({pathname:'/bottles' as never,params:conceptId?{concept:conceptId}:{}})}/>}<Action label={w('compare')+(selected.length?` · ${selected.length}`:'')} selected={view==='select'} onPress={()=>setView('select')}/><Text accessibilityLiveRegion="polite" style={ws.label}>{visible.length} {w('products')}</Text></View>
    {!!owned.error&&<Panel><Text accessibilityRole="alert" style={ws.error}>{labText(locale,'storageError')}</Text><Action label={labText(locale,owned.hydrated?'retrySave':'retry')} onPress={()=>void(owned.hydrated?owned.retrySave():owned.load())}/></Panel>}
    {!!error&&<Text accessibilityRole="alert" style={ws.error}>{error}</Text>}
    {view==='select'&&<SelectionTray selected={selected} locale={locale} comparisonLocked={comparisonLocked} onClear={clearComparison} onCancel={cancelComparison} onOpen={()=>setView('compare')} onPilot={openGinExample}/>}
    {!visible.length&&<Panel><Text style={ws.body}>{w('empty')}</Text></Panel>}
    <View style={ws.twoCol}>{visible.slice(0,limit).map(b=><BottleCard key={b.id} bottle={b} locale={locale} compareMode={view==='select'} compared={compare.includes(b.id)} compareDisabled={comparisonLocked||!compare.includes(b.id)&&(compare.length===3||selected.length>0&&selected[0]!.family!==b.family)} detailsOpen={openBottle===b.id} owned={owned.ids.includes(b.id)} ownershipHydrated={owned.hydrated} labHydrated={lab.hydrated} onToggleDetails={()=>setOpenBottle(openBottle===b.id?'':b.id)} onToggleCompare={()=>toggleCompare(b.id)} onToggleOwned={()=>owned.toggle(b.id)} onTrial={()=>trial(b)}/>)}</View>
    {visible.length>limit&&<Action label={w('more')} onPress={()=>setLimit(limit+24)}/>}<Text style={ws.muted}>{w('local')}</Text>
    </>}
    {selected.length>=2&&<View style={view==='compare'?undefined:styles.hiddenComparison}>
      <FocusedComparison selected={selected} locale={locale} unit={unit} comparisonLocked={comparisonLocked} onBack={()=>leaveFocusedComparison('select')} onClose={()=>leaveFocusedComparison('browse')} onClear={clearComparison} onRemove={removeFromFocusedComparison}/>
    </View>}
  </Workspace>;
}

function SelectionTray({selected,locale,comparisonLocked,onClear,onCancel,onOpen,onPilot}:{selected:Bottle[];locale:Locale;comparisonLocked:boolean;onClear:()=>void;onCancel:()=>void;onOpen:()=>void;onPilot:()=>void}){
  const p=(key:Parameters<typeof bottleControlsText>[1],values?:Record<string,string|number>)=>bottleControlsText(locale,key,values);
  const r=(key:Parameters<typeof comparisonEvidenceText>[1])=>comparisonEvidenceText(locale,key);
  return <Panel title={p('selectedBottles')}><Text style={ws.body}>{selected.length?p('selectedCount',{count:selected.length}):p('compareIntro')}</Text>
    {!!selected.length&&<View style={styles.selectedNames}>{selected.map(bottle=>{
      const name=bottleDisplayName(bottle,locale),original=bottleDisplayName(bottle);
      return <View key={bottle.id}><Text style={ws.muted}>• {name}</Text>{name!==original&&<Text style={styles.originalName}>{p('originalName')}: {original}</Text>}</View>;
    })}</View>}
    {selected.length===1&&<Text style={ws.muted}>{p('continueSelecting')}</Text>}
    <View style={ws.row}>{!selected.length&&<Action label={r('startPilot')} disabled={comparisonLocked} onPress={onPilot}/>} {selected.length>=2&&<Action label={p('openComparison')} onPress={onOpen}/>} {!!selected.length&&<Action quiet label={p('clearSelection')} disabled={comparisonLocked} onPress={onClear}/>}<Action quiet label={p('cancelComparison')} disabled={comparisonLocked} onPress={onCancel}/></View>
  </Panel>;
}

function FocusedComparison({selected,locale,unit,comparisonLocked,onBack,onClose,onClear,onRemove}:{selected:Bottle[];locale:Locale;unit:Parameters<typeof BottleComparisonLab>[0]['unit'];comparisonLocked:boolean;onBack:()=>void;onClose:()=>void;onClear:()=>void;onRemove:(id:string)=>void}){
  const p=(key:Parameters<typeof bottleControlsText>[1])=>bottleControlsText(locale,key);
  const stack=useWindowDimensions().width<540;
  const actionStyle=stack?styles.stackedAction:styles.equalAction;
  return <View style={styles.focused}><View style={[ws.actionGroup,stack&&styles.stacked]}><Action style={actionStyle} label={p('backToSelection')} disabled={comparisonLocked} onPress={onBack}/><Action style={actionStyle} label={p('closeComparison')} disabled={comparisonLocked} onPress={onClose}/><Action style={actionStyle} label={p('clearSelection')} disabled={comparisonLocked} onPress={onClear}/></View>
    <BottleComparisonTable selected={selected} locale={locale} disabled={comparisonLocked} onRemove={onRemove}/>
    <BottleComparisonLab key={selected.map(b=>b.id).join('|')} selected={selected} locale={locale} unit={unit}/>
  </View>;
}

function BottleCard({bottle,locale,compareMode,compared,compareDisabled,detailsOpen,owned,ownershipHydrated,labHydrated,onToggleDetails,onToggleCompare,onToggleOwned,onTrial}:{bottle:Bottle;locale:Locale;compareMode:boolean;compared:boolean;compareDisabled:boolean;detailsOpen:boolean;owned:boolean;ownershipHydrated:boolean;labHydrated:boolean;onToggleDetails:()=>void;onToggleCompare:()=>void;onToggleOwned:()=>void;onTrial:()=>void}){
  const w=(key:WorkspaceKey)=>workText(locale,key);const p=(key:Parameters<typeof bottleControlsText>[1],values?:Record<string,string|number>)=>bottleControlsText(locale,key,values);const name=bottleDisplayName(bottle,locale),original=bottleDisplayName(bottle);
  const detailsLabel=p(detailsOpen?'closeDetails':'openDetails',{name});
  return <View style={ws.column}><Panel>
    <Pressable accessibilityRole="button" accessibilityLabel={detailsLabel} accessibilityState={{expanded:detailsOpen}} onPress={onToggleDetails} style={({pressed})=>[styles.cardLead,pressed&&styles.pressed]}>
      <BottlePhoto bottle={bottle} locale={locale}/><View style={styles.cardTitle}><Text style={styles.cardFact}>{bottle.brandName}</Text><Text style={ws.heading}>{name}</Text>{name!==original&&<Text style={styles.originalName}>{p('originalName')}: {original}</Text>}<Text style={styles.cardFact}>{familyName(bottle.family,locale)} · {bottle.abv===null?w('unknown'):`${bottle.abv}%`}</Text>{owned&&<Text style={styles.owned}>{w('owned')}</Text>}<Text style={styles.detailsCue}>{w('details')} {detailsOpen?'−':'＋'}</Text></View>
    </Pressable>
    <Text numberOfLines={3} style={ws.body}>{bottle.profile[locale]}</Text>
    {compareMode&&<Action label={compared?p('removeFromComparison'):p('addToComparison')} selected={compared} disabled={compareDisabled} onPress={onToggleCompare}/>}
    {detailsOpen&&<View style={styles.details}><Action label={owned?'✓ '+w('removeOwned'):'＋ '+w('add')} selected={owned} disabled={!ownershipHydrated} onPress={onToggleOwned}/><BottleFacts b={bottle} locale={locale}/><BottlePhotoSource bottleId={bottle.id} locale={locale}/><Action label={w('trial')} disabled={!labHydrated} onPress={onTrial}/>{bottle.ingredientIds.map(id=><Action key={id} label={(catalogue.ingredients.find(i=>i.id===id)?.name[locale]??id)+' ↗'} onPress={()=>router.push({pathname:'/ingredients/[id]' as never,params:{id}})}/>)}</View>}
  </Panel></View>;
}

function BottleFacts({b,locale}:{b:Bottle;locale:Locale}){const w=(key:WorkspaceKey)=>workText(locale,key);return <View style={{gap:10}}><Text style={ws.label}>{bottleProfileLabel(b.profileBasis,locale)}</Text><Text style={ws.body}>{b.profile[locale]}</Text><Text style={ws.muted}>{w('abv')}: {b.abv===null?w('unknown'):`${b.abv}%`}</Text><Text style={ws.muted}>{w('market')}: {/unspecified|not specified/i.test(b.market)?w('marketUnspecified'):b.market}</Text><Text style={ws.muted}>{w('abvScope')}</Text></View>;}

const styles=StyleSheet.create({
  selectedNames:{gap:3},
  focused:{gap:18},
  stacked:{flexDirection:'column'},
  stackedAction:{minHeight:44},
  equalAction:{flex:1,minWidth:0},
  hiddenComparison:{display:'none'},
  cardLead:{minHeight:164,flexDirection:'row',alignItems:'flex-start',gap:12,borderRadius:radii.small},
  cardTitle:{flex:1,minWidth:0,gap:6},
  cardFact:{color:colors.muted,fontSize:editorialType.control,lineHeight:21,fontVariant:['tabular-nums']},
  originalName:{color:colors.muted,fontSize:editorialType.control,lineHeight:20},
  detailsCue:{color:colors.accent,fontSize:editorialType.control,lineHeight:21,fontWeight:'600',paddingTop:4},
  owned:{color:colors.accent,fontSize:editorialType.control,lineHeight:20,fontWeight:'700'},
  details:{gap:14,borderTopWidth:1,borderTopColor:colors.border,paddingTop:14},
  pressed:{opacity:0.72},
});

