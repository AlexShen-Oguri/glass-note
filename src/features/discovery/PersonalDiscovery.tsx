import React,{useEffect,useMemo,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import type {Locale,SearchQuery} from '../../domain/contracts';
import {catalogue} from '../../content/catalogue';
import {DISCOVERY_MODEL_REVISION,recommendDiscovery,type DiscoveryRecommendation,type DiscoveryRecommendations} from '../../domain/taste';
import {discoveryQueryFingerprint} from '../../domain/discovery/pagination';
import {discoverySessionStore,type DiscoverySession} from '../../platform/discoverySession';
import {useTaste} from '../../platform/TasteProvider';
import {recommendationText as copy} from '../../i18n/recommendations';
import {colors, editorialType, typography} from '../../theme/tokens';
import {EditorialTitle,Heading,editorialName} from '../navigation/Heading';

const shelfSize = 7;

function recommendations(query:SearchQuery,locale:Locale,state:ReturnType<typeof useTaste>['savedState'],session:DiscoverySession, excludeId?:string, availableVersions?:ReadonlySet<string>):DiscoveryRecommendations{
  return recommendDiscovery(catalogue,{...query,locale},state,{seed:`${DISCOVERY_MODEL_REVISION}:${session.seed}:${session.round}`,limit:shelfSize,coldStartRound:session.round,excludeExplorationCocktailIds:session.excludedExplorationCocktailIds,excludeCocktailId:excludeId,availableVersionIds:availableVersions});
}

export function PersonalDiscovery({query,locale,compact,gap,renderCard,excludeId,availableVersions}:{query:SearchQuery;locale:Locale;compact:boolean;gap:number;excludeId?:string;availableVersions?:ReadonlySet<string>;renderCard:(item:DiscoveryRecommendation,index:number,stretch:boolean)=>React.ReactNode}){
  const taste=useTaste();
  const [session,setSession]=useState(()=>discoverySessionStore.read());
  const [exhausted,setExhausted]=useState(false);
  const fingerprint=discoveryQueryFingerprint(query,locale);
  const result=useMemo(()=>{if(!taste.hydrated)return null;try{return recommendations(query,locale,taste.savedState,session,excludeId,availableVersions);}catch{return null;}},[fingerprint,taste.hydrated,taste.savedState,session,excludeId,availableVersions]);
  useEffect(()=>setExhausted(false),[fingerprint,taste.savedState]);
  const cold=!result||result.diagnostics.trainingObservationCount===0;
  const exploration=result?.items.find(item=>item.kind==='explore');
  const available=Boolean(result&&result.status!=='unavailable');
  const coldCanRotate=Boolean(cold && result && result.diagnostics.candidateCount>shelfSize);
  const count=result?.items.length??0;
  const spanRows=!compact&&count>=5;
  const supportColumns=compact?2:count===4?3:Math.max(2,Math.ceil((count-1)/2));
  const gridTemplateColumns=spanRows?`minmax(0,1.38fr) repeat(${supportColumns},minmax(0,1fr))`:`repeat(${supportColumns},minmax(0,1fr))`;
  const nextExploration=()=>{
    if(!exploration||exhausted)return;
    const current=discoverySessionStore.read();
    const preview={...current,round:current.round+1,excludedExplorationCocktailIds:[exploration.cocktailId]};
    try{
      const next=recommendations(query,locale,taste.savedState,preview,excludeId,availableVersions);
      if(!next.items.some(item=>item.kind==='explore'&&item.cocktailId!==exploration.cocktailId)){setExhausted(true);return;}
      setSession(discoverySessionStore.advance(exploration.cocktailId));
    }catch{setExhausted(true);}
  };
  return <View testID="discovery-recommendations" style={s.section}>
    <View style={[s.header,compact&&s.headerCompact]}>
      <View style={s.titleBlock}><Heading level={2} style={s.title} accessibilityLabel={copy(locale,cold?'coldTitle':'forYou')}>
          <EditorialTitle title={cold?'Start Here':'For You'}/>
        </Heading>{editorialName(locale,copy(locale,cold?'coldTitle':'forYou'))&&<Text style={s.sectionName}>{copy(locale,cold?'coldTitle':'forYou')}</Text>}
      </View>
      {available?<Text style={[s.hint,s.headerHint,compact&&s.headerHintCompact]}>{copy(locale,cold?'coldHint':exploration&&count===shelfSize?'personalizedHint':'limitedHint')}</Text>:null}
      {coldCanRotate?<Pressable accessibilityRole="button" onPress={()=>setSession(discoverySessionStore.advance())}
        style={({pressed})=>[s.action,s.headerAction,compact&&s.headerActionCompact,pressed&&s.pressed]}><Text style={s.actionText}>{copy(locale,'anotherBatch')}</Text></Pressable>:null}
      {exploration?<Pressable accessibilityRole="button" accessibilityState={{disabled:exhausted}} disabled={exhausted}
        onPress={nextExploration} style={({pressed})=>[s.action,s.headerAction,compact&&s.headerActionCompact,exhausted&&s.disabled,pressed&&s.pressed]}>
        <Text style={s.actionText}>{copy(locale,'exploreAnother')}</Text></Pressable>:null}
    </View>
    {!taste.hydrated&&!taste.error?<Text style={s.hint}>{copy(locale,'loading')}</Text>:null}
    {taste.error?<View style={s.notice}><Text accessibilityRole="alert" style={s.hint}>{copy(locale,taste.error==='read'?'readError':'writeError')}</Text><Pressable accessibilityRole="button" disabled={taste.saving} onPress={()=>void taste.retry()} style={({pressed})=>[s.action,pressed&&s.pressed]}><Text style={s.actionText}>{copy(locale,taste.saving?'retrying':'retry')}</Text></Pressable></View>:null}
    {taste.hydrated&&!available?<Text style={s.hint}>{copy(locale,'unavailable')}</Text>:null}
    {exhausted?<Text accessibilityLiveRegion="polite" style={s.hint}>{copy(locale,'noMoreExploration')}</Text>:null}
    {result&&result.diagnostics.omittedTrainingRecipeCount>0?<Text style={s.hint}>{copy(locale,'trainingBudget',{count:result.diagnostics.trainingRecipeCount})}</Text>:null}
    {result?.items.length ? <View testID="discovery-spread" style={[s.spread,{gap,gridTemplateColumns} as never]}>
      {result.items.map((item,index) =>
        <View key={item.cocktailId} testID={`recommendation-${item.kind}`} style={[s.cell,index===0&&(spanRows?s.feature:s.fullFeature)]}>
          {renderCard(item,index,index===0&&spanRows)}
        </View>)}
    </View> : null}
  </View>;
}

const s=StyleSheet.create({
  section:{gap:18,borderBottomWidth:1,borderColor:colors.border,marginTop:22,paddingBottom:28},
  header:{display:'grid',gridTemplateColumns:'auto minmax(0,1fr) auto',alignItems:'center',columnGap:12,borderBottomWidth:1,borderColor:colors.ruleStrong} as never,
  headerCompact:{gridTemplateColumns:'minmax(0,1fr) auto',paddingBottom:8,rowGap:4} as never,
  titleBlock:{minWidth:0,flexDirection:'row',alignItems:'baseline',columnGap:10,rowGap:0,flexWrap:'wrap'},
  headerHint:{gridColumn:2} as never,
  headerHintCompact:{gridColumn:'1 / -1',gridRow:2} as never,
  headerAction:{gridColumn:3,maxWidth:220} as never,
  headerActionCompact:{gridColumn:2,gridRow:1,maxWidth:130} as never,
  title:{fontFamily:typography.latinDisplay,fontSize:43,lineHeight:51,fontWeight:'400',color:colors.text},
  sectionName:{fontFamily:typography.body,fontSize:17,color:colors.text},
  hint:{fontSize:editorialType.metadata,lineHeight:21,color:colors.secondary,flexShrink:1},
  spread:{display:'grid',alignItems:'stretch'} as never,cell:{minWidth:0},
  feature:{gridRow:'span 2'} as never,
  fullFeature:{gridColumn:'1 / -1'} as never,
  notice:{gap:10,alignItems:'flex-start'},
  action:{minWidth:44,minHeight:44,paddingHorizontal:4,alignItems:'center',justifyContent:'center'},
  actionText:{fontSize:editorialType.control,lineHeight:20,color:colors.accent,textAlign:'center'},
  pressed:{opacity:.7},disabled:{opacity:.42},
});
