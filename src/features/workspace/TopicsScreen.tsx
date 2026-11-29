import {CocktailOriginalName} from '../names/OriginalName';
import React,{useState} from 'react';
import {Linking,Pressable,Text,View} from 'react-native';
import {router,useLocalSearchParams} from 'expo-router';
import {researchTopics,type ResearchWork} from '../../content/topics';
import {sourceDisclosureFor} from '../../content/source-disclosure';
import {getResearchWorkView,type ResearchMaterialView} from '../../content/localization/research';
import {catalogue} from '../../content/catalogue';
import {normalizeSearchText,scoreTextSearch,formatAmount} from '../../domain/search';
import {preparationStatus} from '../../domain/preparations';
import {buildTopicDirectory,topicYearLabel} from '../../domain/research/directory';
import {sourceDisclosureText} from '../../i18n/source-disclosure';
import {useApp} from '../../platform/AppProvider';
import {useFavorites} from '../../platform/FavoritesProvider';
import {labText} from '../../i18n/lab';
import {workText,type WorkspaceKey} from '../../i18n/workspace';
import {lib} from '../../i18n/library';
import {topicText} from '../../i18n/topics';
import {topicDirectoryText} from '../../i18n/topic-directory';
import {Action,Field,Fold,Panel,Workspace,ws} from './ui';
import {PreparationPanel} from '../recipe/PreparationPanel';
import {Heading} from '../navigation/Heading';
import TopicSelector from './research/TopicSelector';
import TopicDirectory from './research/TopicDirectory';
import ResearchAudit from './research/ResearchAudit';
import {ComparisonCell, ComparisonRow, ComparisonTable, comparisonType} from './ComparisonTable';
import {Statistic} from './editorial';
import {Chip} from './controls';
import {labComparisonText} from '../../i18n/lab-comparison';
import {persistenceText} from '../../i18n/local-persistence';

export default function TopicsScreen(){
  const {locale,unit}=useApp();const w=(key:WorkspaceKey)=>workText(locale,key);const favorites=useFavorites();
  const params=useLocalSearchParams<{topic?:string|string[]}>();
  const routeTopic=Array.isArray(params.topic)?params.topic[0]:params.topic;
  const topic=routeTopic?researchTopics.find(item=>item.id===routeTopic):undefined;
  const [search,setSearch]=useState('');const [complete,setComplete]=useState(false);const [compare,setCompare]=useState<string[]>([]);const [showOriginal,setShowOriginal]=useState(false);
  const tokens=normalizeSearchText(search).split(' ').filter(Boolean);
  const matches=(value:string)=>!tokens.length||scoreTextSearch(search,[value])>0;
  const materialLine=(item:ResearchMaterialView)=>`${item.amount?item.amount+' · ':''}${item.name}`;
  const sourceMaterialSearch=(work:ResearchWork)=>work.materials.flatMap(item=>'name' in item?[item.name.en,item.amount??'']:[item.en]);
  const researchSearch=(work:ResearchWork,view:ReturnType<typeof getResearchWorkView>,translatedView:ReturnType<typeof getResearchWorkView>)=>[
    view.title,view.author,view.bar,view.region,view.stage,view.summary,view.original,
    ...view.materials.flatMap(item=>[item.name,item.amount??'']),...(view.method??[]),...(view.missingDetails??[]),
    ...(view.preparations??[]).flatMap(prep=>[prep.name,...prep.ingredients.flatMap(item=>[item.name,item.amount??'']),...prep.method]),
    translatedView.title,translatedView.author,translatedView.bar,translatedView.region,translatedView.stage,translatedView.summary,
    ...translatedView.materials.flatMap(item=>[item.name,item.amount??'']),...(translatedView.method??[]),...(translatedView.missingDetails??[]),
    ...(translatedView.preparations??[]).flatMap(prep=>[prep.name,...prep.ingredients.flatMap(item=>[item.name,item.amount??'']),...prep.method]),
    work.title,work.author,work.year,work.bar,work.region,work.award,work.original,...sourceMaterialSearch(work),...(work.method??[]),
    ...(work.preparations??[]).flatMap(prep=>[prep.name.en,...prep.ingredients.flatMap(item=>[item.name.en,item.amount??'']),...prep.method]),
  ].filter(Boolean).join(' ');
  const resetDetail=()=>{setSearch('');setComplete(false);setCompare([]);setShowOriginal(false);};
  const selectTopic=(item:(typeof researchTopics)[number])=>{resetDetail();router.push({pathname:'/topics',params:{topic:item.id}} as never);};
  const showDirectory=()=>{resetDetail();router.replace('/topics' as never);};
  const title=labText(locale,'topics');
  if(!topic)return <Workspace section="topics" latinTitle="Research Collections" title={title} subtitle={w('topicIntro')}>
    <TopicDirectory topics={researchTopics} locale={locale} onSelect={selectTopic}/>
  </Workspace>;
  const versions=topic.versionIds.map(id=>catalogue.versions.find(v=>v.id===id)!).filter(v=>v&&(!complete||preparationStatus(v.id)==='disclosed')&&matches([catalogue.cocktails.find(c=>c.id===v.cocktailId)?.name[locale],catalogue.sources.find(s=>s.id===v.sourceId)?.author,...v.ingredients.map(i=>catalogue.ingredients.find(m=>m.id===i.ingredientId)?.name[locale]),...v.steps[locale]].join(' ')));
  const chosen=compare.map(id=>catalogue.versions.find(v=>v.id===id)!).filter(Boolean);
  const allSaved=topic.versionIds.length>0&&topic.versionIds.every(id=>favorites.versionIds.includes(id));
  const researchRows=(topic.research??[]).filter(work=>!work.catalogueVersionId||!topic.versionIds.includes(work.catalogueVersionId)).map(work=>({work,view:getResearchWorkView(work,locale,showOriginal),translatedView:getResearchWorkView(work,locale),audit:sourceDisclosureFor(topic.id,work.id)})).filter(({work,view,translatedView})=>matches(researchSearch(work,view,translatedView)));
  const directoryEntry=buildTopicDirectory([topic],catalogue,locale)[0]!;
  const detailTitle=topic.kind==='bar'?topic.venue?.name??topic.competition:topic.competition;
  const selectionNote=topic.research?topicText(locale,'recipeResearch'):topicDirectoryText(locale,topic.kind==='bar'?'barSelectionNote':'competitionSelectionNote');
  return <Workspace section="topics" latinTitle="Research Collections" title={title} subtitle={w('topicIntro')}>
    <TopicSelector locale={locale} onBack={showDirectory}/>
    <Panel><Text style={ws.muted}>{[topicYearLabel(topic),topic.venue?.city??topic.region].filter(Boolean).join(' · ')}</Text><Heading level={2} style={ws.heading}>{detailTitle}</Heading>{topic.kind==='bar'&&topic.competition!==detailTitle&&<Text style={ws.body}>{topic.competition}</Text>}{topic.organization&&<Text style={ws.muted}>{topicText(locale,'organizer')}: {topic.organization}</Text>}<View style={ws.summary}><Statistic value={directoryEntry.workCount} label={w('collected')} valueStyle={ws.statisticValue}/>
      {topic.officialCount!==null&&<Statistic value={topic.officialCount} label={w('officialCount')} valueStyle={ws.statisticValue}/>}</View>{topic.officialCount!==null&&directoryEntry.workCount<topic.officialCount&&<Text style={ws.muted}>{topicText(locale,'partialCoverage')}</Text>}<Text style={ws.muted}>{selectionNote}</Text><Text style={ws.muted}>{topic.source.title} · {sourceDisclosureText(locale,'checkedOn',{date:topic.source.checkedAt})}</Text><Pressable accessibilityRole="link" accessibilityLabel={topicText(locale,'officialSource')} onPress={()=>void Linking.openURL(topic.source.url)} style={ws.action}><Text style={ws.actionText}>{topicText(locale,'officialSource')} ↗</Text></Pressable>{topic.versionIds.length>0&&<Action label={w(allSaved?'savedList':'saveList')} selected={allSaved} disabled={!favorites.hydrated||!!favorites.error} onPress={()=>topic.versionIds.forEach(id=>favorites.setSaved(id,true))}/>}</Panel>
    {topic.versionIds.length>0&&favorites.error&&<Panel>
      <Text accessibilityRole="alert" style={ws.error}>{persistenceText(locale,favorites.error==='read'?'readTitle':'writeTitle')}</Text>
      <Action label={persistenceText(locale,'retry')} disabled={favorites.saving} onPress={()=>void favorites.retry()}/>
    </Panel>}
    {topic.research&&<View testID="topic-action-group" style={ws.actionGroup}><Action style={ws.groupAction} label={topicText(locale,'translationMode')} selected={!showOriginal} onPress={()=>setShowOriginal(false)}/><Action style={ws.groupAction} label={topicText(locale,'originalMode')} selected={showOriginal} onPress={()=>setShowOriginal(true)}/><Text style={ws.muted}>{topicText(locale,showOriginal?'originalNote':'translationNote')}</Text></View>}
    <Field label={w('topicSearch')} value={search} onChange={setSearch}/>
    {topic.versionIds.length>0&&<View style={ws.row}><Chip label={w('all')} selected={!complete} onPress={()=>setComplete(false)}/><Chip label={lib(locale,'documented')} selected={complete} onPress={()=>setComplete(!complete)}/><Text accessibilityLiveRegion="polite" style={ws.label}>{versions.length}</Text></View>}
    {chosen.length>0&&<Panel title={labText(locale,'compare')}>
      <View style={ws.row}>{chosen.map(v=><Chip key={v.id} selected label={(catalogue.cocktails.find(c=>c.id===v.cocktailId)?.name[locale]??v.id)+' ×'} onPress={()=>setCompare(compare.filter(id=>id!==v.id))}/>)}</View>
      <ComparisonTable label={labText(locale,'compare')} scrollHint={labComparisonText(locale,'scrollHint')} columns={chosen.length}>
        <ComparisonRow>{chosen.map(v=><ComparisonCell key={v.id} header>
          <Text style={comparisonType.title}>{catalogue.cocktails.find(c=>c.id===v.cocktailId)?.name[locale]}</Text>
        </ComparisonCell>)}</ComparisonRow>
        <ComparisonRow>{chosen.map(v=><ComparisonCell key={v.id}>
          {v.ingredients.map((i,n)=>{
            const amount=formatAmount(i.amount,i.unit,unit);
            return <Text key={n} style={comparisonType.value}>{amount.amount} {amount.unit} · {catalogue.ingredients.find(m=>m.id===i.ingredientId)?.name[locale]}{i.note?` · ${i.note[locale]}`:''}</Text>;
          })}
        </ComparisonCell>)}</ComparisonRow>
        <ComparisonRow>{chosen.map(v=><ComparisonCell key={v.id}>
          <Action label={w('openRecipe')} onPress={()=>router.push({pathname:'/cocktails/[id]' as never,params:{id:v.cocktailId,version:v.id,from:'professional'}})}/>
        </ComparisonCell>)}</ComparisonRow>
      </ComparisonTable>
    </Panel>}
    <View style={ws.twoCol}>{versions.map(v=>{const c=catalogue.cocktails.find(c=>c.id===v.cocktailId)!;return <View key={v.id} style={ws.column}><Panel><Text style={ws.heading}>{c.name[locale]}</Text><CocktailOriginalName cocktail={c} locale={locale} /><Text style={ws.body}>{v.profileNote[locale]}</Text><PreparationPanel versionId={v.id} locale={locale}/><View testID="topic-action-group" style={ws.actionGroup}><Action style={ws.groupAction} label={w('openRecipe')} selected onPress={()=>router.push({pathname:'/cocktails/[id]' as never,params:{id:v.cocktailId,version:v.id,from:'professional'}})}/><Action style={ws.groupAction} label={w(compare.includes(v.id)?'compared':'addCompare')} disabled={!compare.includes(v.id)&&compare.length===3} onPress={()=>setCompare(compare.includes(v.id)?compare.filter(id=>id!==v.id):[...compare,v.id])}/></View></Panel></View>;})}</View>
    <View style={ws.twoCol}>{researchRows.map(({work:r,view,audit})=><View key={r.id} style={ws.column}><Panel><Heading level={3} style={ws.heading}>{view.title}</Heading><Text style={ws.body}>{[view.author,view.bar,view.year].filter(Boolean).join(' · ')}</Text>{view.region&&<Text style={ws.body}>{topicText(locale,'region')}: {view.region}</Text>}{view.stage&&<Text style={ws.body}>{topicText(locale,'stage')}: {view.stage}</Text>}<Text style={ws.muted}>{view.disclosure==='identity-only'?topicText(locale,'identityOnly'):topicText(locale,'recipeResearch')}</Text>{view.materials.length>0&&<Fold title={showOriginal?topicText(locale,'originalSourceFacts'):topicText(locale,'sourceFacts')} initial>{showOriginal&&<Text style={ws.muted}>{topicText(locale,'originalNote')}</Text>}<Text style={ws.label}>{topicText(locale,'finishedServe')}</Text>{view.materials.map((m,n)=><Text key={n} style={ws.body}>{materialLine(m)}</Text>)}{view.method&&<View style={{gap:8}}><Text style={ws.label}>{topicText(locale,'method')}</Text>{view.method.map((step,n)=><Text key={n} style={ws.body}>{n+1}. {step}</Text>)}</View>}{view.preparations?.map(prep=><View key={prep.id} style={{gap:8}}><Text style={ws.heading}>{topicText(locale,'preparations')}: {prep.name}</Text><Text style={ws.label}>{topicText(locale,'preparationIngredients')}</Text>{prep.ingredients.map((m,n)=><Text key={n} style={ws.body}>{materialLine(m)}</Text>)}<Text style={ws.label}>{topicText(locale,'method')}</Text>{prep.method.map((step,n)=><Text key={n} style={ws.body}>{n+1}. {step}</Text>)}</View>)}</Fold>}{view.missingDetails&&view.missingDetails.length>0&&<Fold title={topicText(locale,'sourceGaps')} initial>{view.missingDetails.map((detail,n)=><Text key={n} style={ws.body}>• {detail}</Text>)}</Fold>}{view.summary&&<Fold title={topicText(locale,'editorial')}><Text style={ws.body}>{view.summary}</Text></Fold>}{view.original&&<Fold title={topicText(locale,'originalMaterialList')}><Text style={ws.body}>{view.original}</Text></Fold>}{view.source&&<View style={{gap:8}}><Text style={ws.muted}>{view.source.title} · {sourceDisclosureText(locale,'checkedOn',{date:view.source.checkedAt})}</Text><Pressable accessibilityRole="link" accessibilityLabel={`${topicText(locale,'officialSource')}: ${view.title}`} onPress={()=>void Linking.openURL(view.source!.url)} style={ws.action}><Text style={ws.actionText}>{topicText(locale,'officialSource')} ↗</Text></Pressable></View>}{audit?<ResearchAudit locale={locale} review={audit.review}/>:null}</Panel></View>)}</View>
    {!versions.length&&!researchRows.length&&<Panel><Text style={ws.body}>{w('empty')}</Text></Panel>}
  </Workspace>;
}
