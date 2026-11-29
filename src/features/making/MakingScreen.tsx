import {recipeDisplayName} from '../../content/localization/display';
import {CocktailOriginalName} from '../names/OriginalName';
import {router,useIsFocused,useLocalSearchParams} from 'expo-router';
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Platform,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {catalogue} from '../../content/catalogue';
import {bottles} from '../../content/bottles';
import {makingTechniques} from '../../content/making-techniques';
import type {Locale} from '../../domain/contracts';
import {bottleDisplayName} from '../../domain/bottles/format';
import {createSession,evaluateSessionRows,findResumableSession,recipeFingerprint,recipeSnapshot,resolveMakingSteps,scaleRecipe,sessionSupplyOptions,updateSession} from '../../domain/making';
import type {MakingAssumptions,MakingContext,MakingRecipe,MakingSession,MakingSupplyBinding} from '../../domain/making/types';
import {formatAmount} from '../../domain/search';
import {makingText} from '../../i18n/making';
import {materialText} from '../../i18n/materials';
import {preparationCopy} from '../../i18n/preparations';
import {flowText} from '../../i18n/editorial-flow';
import {tm} from '../../i18n/taste';
import {media} from '../../media';
import {colors,editorialLayout,editorialType,typography} from '../../theme/tokens';
import {refinementText} from '../../i18n/experience-refinement';
import type {UiKey} from '../../i18n/keys';
import {t} from '../../i18n/ui';
import {useApp} from '../../platform/AppProvider';
import {useMaking} from '../../platform/MakingProvider';
import {usePantry} from '../../platform/PantryProvider';
import {useBottles} from '../../platform/BottleProvider';
import {MotionTransition} from '../motion';
import {motionData} from '../motion/attributes';
import {useSceneTransition} from '../motion/SceneTransition';
import {RecipeAbv} from './RecipeAbv';
import {Heading} from '../navigation/Heading';
import {makingStyles as s} from './styles';
import {Disclosure,PersistenceNotice} from './ui';
import {PhotoFrame,serif,useViewport} from '../discovery/components';
import {Button} from '../workspace/controls';

const first=(value:string|string[]|undefined)=>Array.isArray(value)?value[0]:value;
const newId=()=>`make-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,9)}`;
type AssumptionsIntent={sessionId:string;assumptions:MakingAssumptions;includedOptionalRowIds:readonly string[]};

export function MakingScreen(){
  const {run}=useSceneTransition();
  const scroll=useRef<ScrollView>(null);
  const {width}=useViewport();
  const phone=width<=editorialLayout.phoneMax;
  const gutter=phone?20:width>=editorialLayout.wideMin?64:36;
  const [,setPresentation]=useState(0);
  const app=useApp(),making=useMaking(),pantry=usePantry(),ownedBottles=useBottles(),params=useLocalSearchParams<{session?:string|string[];version?:string|string[]}>();
  const suppliesReady=pantry.hydrated&&ownedBottles.hydrated&&!pantry.error&&!ownedBottles.error;
  const supplyError=pantry.error??ownedBottles.error;
  const context:MakingContext={catalogue,pantry:pantry.pantry,ownedBottleIds:ownedBottles.ids,bottles,making:making.state};
  const sessionId=first(params.session),versionId=first(params.version);
  const session=making.state.sessions.find(item=>item.id===sessionId);
  const recipe=session?.recipe??(versionId?recipeSnapshot(catalogue,versionId):undefined);
  const [busy,setBusy]=useState(false),[error,setError]=useState(false);
  const [persistedSave,setPersistedSave]=useState<AssumptionsIntent&{revision:number}>();
  const assumptionsIntent=useRef<AssumptionsIntent|null>(null);
  const focused=useIsFocused(),focusedRef=useRef(focused),confirmed=useRef(new Set<string>());
  focusedRef.current=focused;
  const pending=useRef<{id:string;recipe:MakingRecipe}|null>(null),starting=useRef(false),mounted=useRef(true),activeVersion=useRef(versionId);
  activeVersion.current=versionId;
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
  const copy=(key:Parameters<typeof makingText>[1],values?:Record<string,string|number>)=>makingText(app.locale,key,values);
  const open=(id:string)=>{if(mounted.current&&focusedRef.current)router.replace({pathname:'/make' as never,params:{session:id}});};
  // Opening "Start making" already expresses intent; no second setup/confirmation screen.
  useEffect(()=>{
    if(!focused||sessionId||!versionId||!making.hydrated||making.error||starting.current)return;
    const saved=making.state.sessions.filter(item=>item.recipe.version.id===versionId&&!item.completed)
      .sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt))[0];
    if(saved){open(saved.id);return;}
    if(!suppliesReady)return;
    const target=recipeSnapshot(catalogue,versionId);if(!target)return;
    starting.current=true;setBusy(true);setError(false);
    const id=newId();pending.current={id,recipe:target};
    let destination=id;
    void making.change(state=>{
      const resumable=findResumableSession(state,recipeFingerprint(target),target.version.servings,target.version.id);
      if(resumable){destination=resumable.id;return state;}
      return {...state,sessions:[...state.sessions,createSession(target,id,new Date().toISOString(),{...context,making:state})]};
    }).then(ok=>{if(!mounted.current||activeVersion.current!==versionId)return;if(ok){pending.current=null;open(destination);}else setError(true);},()=>{if(mounted.current)setError(true);}).finally(()=>{starting.current=false;if(mounted.current)setBusy(false);});
  },[sessionId,versionId,making.hydrated,making.error,suppliesReady,focused]);
  const persistAssumptions=async(intent:AssumptionsIntent):Promise<boolean>=>{
    try{
      // Recover any pending store write before reapplying this idempotent request.
      // A successful recovery alone does not prove these assumptions were saved.
      if(making.error&&!await making.retry())return false;
      return await making.change(state=>{
        if(!state.sessions.some(item=>item.id===intent.sessionId))throw Error('session missing');
        return {...state,sessions:state.sessions.map(item=>{
          if(item.id!==intent.sessionId)return item;
          const optionalIds=new Set(item.recipe.version.ingredients.flatMap((row,index)=>row.optional?[`${item.recipe.version.id}:${index}`]:[]));
          const checkedRows=[...item.checkedRows.filter(id=>!optionalIds.has(id)),...intent.includedOptionalRowIds.filter(id=>optionalIds.has(id))];
          // Calculator inputs do not select a different actual supply.
          return updateSession(item,{assumptions:intent.assumptions,checkedRows},new Date().toISOString());
        })};
      });
    }catch{return false;}
  };
  const retry=async()=>{setBusy(true);const intent=assumptionsIntent.current;try{
    const results=await Promise.all([
      intent?persistAssumptions(intent):making.error||error?making.retry():Promise.resolve(true),
      pantry.error?pantry.retry():Promise.resolve(true),
      ownedBottles.error?ownedBottles.hydrated?ownedBottles.retrySave():ownedBottles.load().then(()=>true):Promise.resolve(true),
    ]);
    const ok=results.every(Boolean);setError(!ok);
    if(intent&&results[0]){
      assumptionsIntent.current=null;
      setPersistedSave(previous=>({sessionId:intent.sessionId,assumptions:intent.assumptions,includedOptionalRowIds:intent.includedOptionalRowIds,revision:(previous?.revision??0)+1}));
    }
    if(ok&&pending.current){const item=making.state.sessions.find(item=>item.id===pending.current!.id)??findResumableSession(making.state,recipeFingerprint(pending.current.recipe),pending.current.recipe.version.servings,pending.current.recipe.version.id);if(item){pending.current=null;open(item.id);}else setError(true);}
  }finally{setBusy(false);}};
  const complete=async()=>{if(!session||busy||making.saving||making.error)return;setBusy(true);setError(false);try{const ok=await making.change(state=>({...state,sessions:state.sessions.map(item=>item.id===session.id?updateSession(item,{completed:true},new Date().toISOString()):item)}));setError(!ok);}catch{setError(true);}finally{setBusy(false);}};
  const saving=busy||making.saving;
  const blocked=!session||Boolean(session.completed)||saving||Boolean(making.error);
  const completionLabel=copy(saving?'saving':'complete');
  const changeProgress=async (patch:(current:MakingSession)=>Partial<Pick<MakingSession,'stepIndex'|'checkedRows'>>,scrollToTop=false)=>{
    if(!session||blocked)return;
    setBusy(true);setError(false);
    try {
      const ok=await making.change(state=>({...state,sessions:state.sessions.map(item=>item.id===session.id
        ?updateSession(item,patch(item),new Date().toISOString()):item)}));
      setError(!ok);
      if(ok&&scrollToTop)scroll.current?.scrollTo({y:0,animated:false});
    }catch{setError(true);}finally{setBusy(false);}
  };
  const again=async()=>{if(!session||busy||making.saving||making.error||!suppliesReady)return;setBusy(true);setError(false);const id=pending.current?.id??newId();pending.current={id,recipe:session.recipe};try{const ok=await making.change(state=>{
    if(state.sessions.some(item=>item.id===id))return state;
    const now=new Date().toISOString(),fresh=createSession(session.recipe,id,now);
    // Repeat the saved batch's rules; current ownership can only rebind those supplies.
    const repeated=session.materialSemantics?updateSession({...fresh,materialSemantics:session.materialSemantics,materialBindings:session.materialBindings},{},now,{...context,making:state}):fresh;
    return {...state,sessions:[...state.sessions,repeated]};
  });if(ok){pending.current=null;run(()=>open(id),{label:'调制',automatic:true});}else setError(true);}catch{setError(true);}finally{setBusy(false);}};
  const selectSupply=async(rowId:string,supply:MakingSupplyBinding)=>{if(!session||session.completed||busy||making.saving||making.error||!suppliesReady)return;setBusy(true);setError(false);try{
    const ok=await making.change(state=>({...state,sessions:state.sessions.map(item=>{
      if(item.id!==session.id)return item;
      const bottleIds={...item.assumptions.bottleIds};if(supply.bottleId)bottleIds[rowId]=supply.bottleId;else delete bottleIds[rowId];
      const abv={...item.assumptions.abv},selected=supply.bottleId?bottles.find(bottle=>bottle.id===supply.bottleId):undefined;
      // A new actual supply must not inherit a prior bottle's explicit strength.
      delete abv[rowId];if(selected&&selected.abv!==null&&Number.isFinite(selected.abv))abv[rowId]=selected.abv;
      return updateSession(item,{materialBindings:{...item.materialBindings,[rowId]:supply},assumptions:{...item.assumptions,bottleIds,abv}},new Date().toISOString(),{...context,making:state});
    })}));setError(!ok);
  }catch{setError(true);}finally{setBusy(false);}};
  const saveAssumptions=async(assumptions:MakingAssumptions,includedOptionalRowIds:readonly string[]):Promise<boolean>=>{
    if(!session||session.completed||busy||making.saving||making.error||!suppliesReady)return false;
    setBusy(true);setError(false);
    const intent:AssumptionsIntent={sessionId:session.id,assumptions,includedOptionalRowIds};
    assumptionsIntent.current=intent;
    try{const ok=await persistAssumptions(intent);if(ok)assumptionsIntent.current=null;setError(!ok);return ok;}
    finally{setBusy(false);}
  };
  useEffect(()=>{
    if(session?.completed&&!busy&&!making.saving&&!making.error&&!error&&!confirmed.current.has(session.id))run(()=>{confirmed.current.add(session.id);setPresentation(value=>value+1);},{label:'完成',automatic:true});
  },[session?.id,session?.completed,busy,making.saving,making.error,error,run]);
  const completed=Boolean(session&&confirmed.current.has(session.id));
  useLayoutEffect(()=>{
    if(completed)scroll.current?.scrollTo({y:0,animated:false});
  },[completed]);
  const steps=recipe?resolveMakingSteps(recipe.version.steps,app.locale):[];
  const stepIndex=session?.stepIndex??0;
  const last=stepIndex>=steps.length-1;
  const servings=session?.servings??recipe?.version.servings??1;
  const liveVersion=recipe&&catalogue.versions.find(item=>item.id===recipe.version.id);
  const backToRecipe=()=> {
    if(liveVersion)router.replace({pathname:'/cocktails/[id]',params:{id:liveVersion.cocktailId,version:liveVersion.id}});
    else if(router.canGoBack())router.back();
    else router.replace('/discover');
  };
  return <SafeAreaView style={s.screen} edges={[]}>
    <MotionTransition changeKey={`${sessionId??versionId}:${completed?'completed':stepIndex}`} kind={completed?'completion':'step'} disabled={!focused} style={{flex:1,minHeight:0}}>
      <ScrollView ref={scroll} contentContainerStyle={[s.scroll,{paddingHorizontal:gutter,flexGrow:1}]} automaticallyAdjustKeyboardInsets>
        <View style={s.shell}>
          {!completed&&<Pressable accessibilityRole="link" onPress={()=>run(()=>router.canGoBack()?router.back():router.replace('/discover'),{label:'饮谱',direction:-1,history:router.canGoBack()})} style={s.back}>
            <Text style={layout.back}>← {copy('back')}</Text>
          </Pressable>}
          {making.error||supplyError||error?<PersistenceNotice kind={making.error??supplyError??'write'} retrying={busy} onRetry={()=>void retry()} copy={copy} locale={app.locale}/>:null}
          {(!making.hydrated||!suppliesReady)&&!making.error&&!supplyError?<Text style={s.empty}>{copy('loading')}</Text>:null}
          {recipe?<View style={[layout.spread,phone&&layout.phone]} testID="making-editorial">
            <View style={[layout.main,phone&&layout.phonePanel]}>
              <Text style={layout.identity}>{recipeDisplayName(recipe,app.locale)} · {recipe.version.label[app.locale]||recipe.version.label.en}</Text>
              {!completed?<View>
                <View accessibilityRole="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={steps.length?stepIndex+1:0} style={layout.progress}>
                  {steps.map((_,index)=><View key={index} style={[layout.segment,index<=stepIndex&&layout.segmentActive]} />)}
                </View>
                <Text style={[layout.number,phone&&layout.numberPhone]}>{String(stepIndex+1).padStart(2,'0')}<Text style={layout.total}> / {steps.length}</Text></Text>
                <Heading level={1} testID="making-step-heading" style={[layout.title,phone&&layout.titlePhone]}>{stepIndex===0?copy('prepareTitle'):flowText(app.locale,'instruction')}</Heading>
                <Text {...motionData({motionPart:'detail'})} testID="making-step-instruction" style={[layout.instruction,phone&&layout.instructionPhone]}>{steps[stepIndex]}</Text>
              </View>:<Heading level={1} accessibilityLiveRegion="polite" style={[layout.title,layout.completedTitle]}>{copy('completed')}</Heading>}
              {completed?<View style={layout.completion}>
                <CocktailOriginalName recipe={recipe} locale={app.locale} />
                <Text style={s.body}>{copy('completedIntro')}</Text>
                <View style={layout.actionPair}>
                  <Button pill primary label={tm(app.locale,'recordTaste')} style={layout.action} onPress={()=>session&&router.push({pathname:'/taste',params:{session:session.id}})}/>
                  <Button pill label={flowText(app.locale,'backToRecipe')} style={layout.action} onPress={backToRecipe}/>
                </View>
                <View style={layout.actionPair}>
                  <Button pill label={refinementText(app.locale,'again')} style={layout.action} disabled={busy||making.saving||Boolean(making.error)||!suppliesReady} onPress={()=>void again()}/>
                  <Button pill label={refinementText(app.locale,'backToList')} style={layout.action} onPress={()=>run(()=>router.replace('/discover'),{label:'酒单',direction:-1})}/>
                </View>
              </View>:<>
                <RecipeBody recipe={recipe} session={session} context={context} suppliesReady={suppliesReady} disabled={blocked||!suppliesReady}
                  onSelectSupply={(rowId,supply)=>void selectSupply(rowId,supply)}
                  onCheck={rowId=>void changeProgress(item=>({checkedRows:item.checkedRows.includes(rowId)?item.checkedRows.filter(id=>id!==rowId):[...item.checkedRows,rowId]}))}
                  servings={servings} steps={steps} locale={app.locale} unit={app.unit}/>
                <Text style={layout.data}>{flowText(app.locale,'readyMaterials',{count:session?.checkedRows.length??0,total:recipe.version.ingredients.length})}</Text>
                <View testID="making-step-actions" style={layout.actionPair}>
                  <Button pill label={copy('previous')} disabled={blocked||stepIndex===0} style={layout.action}
                    onPress={()=>void changeProgress(item=>({stepIndex:Math.max(0,item.stepIndex-1)}),true)}/>
                  <Button pill primary label={last?completionLabel:copy('next')} disabled={blocked} style={layout.action}
                    onPress={()=>last?void complete():void changeProgress(item=>({stepIndex:Math.min(steps.length-1,item.stepIndex+1)}),true)}/>
                </View>
                {!last&&<Pressable accessibilityRole="button" onPress={()=>void complete()} disabled={blocked} style={layout.finish}>
                  <Text style={layout.back}>{completionLabel}</Text>
                </Pressable>}
              </>}
            </View>
            <View style={[layout.side,phone&&layout.phonePanel]}>
              <PhotoFrame asset={media[recipe.version.cocktailId]} locale={app.locale} ratio={1} borderRadius={0}/>
              <Text style={layout.caption}>{copy('currentServings',{count:servings})} · {recipe.version.glass[app.locale]||recipe.version.glass.en}</Text>
              {session&&<RecipeAbv recipe={recipe} session={session} locale={app.locale}
                disabled={blocked||!suppliesReady} persistedSave={persistedSave} onSaveAssumptions={saveAssumptions}/>}
              {session&&!busy&&!making.saving&&!making.error&&!error&&<Text accessibilityLiveRegion="polite" style={layout.caption}>✓ {flowText(app.locale,'progressSaved')}</Text>}
            </View>
          </View>:making.hydrated?<Text style={s.empty}>{copy('sessionMissing')}</Text>:null}
        </View>
      </ScrollView>
    </MotionTransition>
  </SafeAreaView>;
}

function RecipeBody({recipe,session,context,suppliesReady,disabled,onSelectSupply,onCheck,servings,steps,locale,unit}:{recipe:MakingRecipe;session?:MakingSession;context:MakingContext;suppliesReady:boolean;disabled:boolean;onSelectSupply:(rowId:string,supply:MakingSupplyBinding)=>void;onCheck:(rowId:string)=>void;servings:number;steps:readonly string[];locale:Locale;unit:'ml'|'oz'}){
  const current=catalogue.versions.find(item=>item.id===recipe.version.id);
  const sameSource=current&&recipeSnapshot(catalogue,current.id);
  const techniques=sameSource&&recipeFingerprint(sameSource)===recipeFingerprint(recipe)?new Set(current.mixingMethods?.map(item=>item.method)):new Set<string>();
  const preparationLabels=preparationCopy(locale);
  const availability=suppliesReady&&session?evaluateSessionRows(context,session):undefined;
  return <>
    <View {...motionData({motionPart:'menu'})} style={{gap:12,paddingBottom:16}}><Heading level={2} style={s.sectionHeading}>{makingText(locale,'ingredients')}</Heading>{scaleRecipe(recipe,servings).map((row,index)=>{
      const amount=formatAmount(row.amount,row.unit,unit),sourceRow=recipe.version.ingredients[index];
      const savedName=recipe.ingredientNames[row.ingredientId],material=session?.materialSemantics?.rows.find(item=>item.rowId===row.rowId);
      const mainName=material?(catalogue.materialConcepts?.find(item=>item.id===material.canonicalId)?.name??catalogue.ingredients.find(item=>item.id===material.canonicalId)?.name??savedName):savedName;
      const name=mainName?.[locale]||mainName?.en||row.ingredientId;
      const sourceName=material?.sourceName[locale]||material?.sourceName.en;
      const binding=session?.materialBindings?.[row.rowId],options=session?.materialSemantics&&suppliesReady?sessionSupplyOptions(session,context,row.rowId):[];
      const hasReplacement=binding&&options.some(option=>option.ingredientId!==binding.ingredientId||option.bottleId!==binding.bottleId);
      const supplyName=(supply:MakingSupplyBinding)=>{const bottle=supply.bottleId?bottles.find(item=>item.id===supply.bottleId):undefined;const ingredient=catalogue.ingredients.find(item=>item.id===supply.ingredientId);return bottle?bottleDisplayName(bottle,locale):ingredient?.name[locale]||ingredient?.name.en||supply.bottleId||supply.ingredientId;};
      const checked=session?.checkedRows.includes(row.rowId)??false;
      const issues=availability?.[index]?.issues;
      const status=!issues?null:issues.includes('missing')?'stockMissing'
        :issues.includes('insufficient')?'stockLow'
          :issues.length?'stockUnknown':'stockRecorded';
      return <View key={row.rowId} style={layout.materialRow}>
        <Pressable accessibilityRole="checkbox" accessibilityLabel={name} aria-checked={checked}
          accessibilityState={{checked,disabled}} disabled={disabled} onPress={()=>onCheck(row.rowId)}
          {...(Platform.OS==='web'?{onKeyDown:(event:React.KeyboardEvent<HTMLElement>)=>{
            if(event.key!==' ')return;
            event.preventDefault();
            if(!disabled&&!event.repeat)onCheck(row.rowId);
          }}:{})}
          style={({pressed})=>[layout.materialControl,pressed&&s.pressed]}>
          <View style={[s.check,checked&&s.checkActive]}>{checked&&<Text style={s.checkText}>✓</Text>}</View>
          <Text style={layout.amount}>{amount.amount} {t(locale,`unit_${amount.unit}` as UiKey)}</Text>
          <View style={s.grow}>
            <Text style={layout.materialName}>{name}{row.optional?` (${makingText(locale,'optional')})`:''}</Text>
            {status&&<Text style={[layout.materialStatus,(status==='stockMissing'||status==='stockLow')&&s.statusMissing]}>• {flowText(locale,status)}</Text>}
          </View>
        </Pressable>
        {sourceName&&sourceName!==name?<Text style={layout.caption}>{materialText(locale,'source')}: {sourceName}</Text>:null}
        {binding&&material?<Text style={layout.caption}>{materialText(locale,'selectedSupply',{ingredient:supplyName(binding)})}</Text>:null}
        {sourceRow?.brandId?<Text style={layout.caption}>{recipe.brandNames[sourceRow.brandId]??sourceRow.brandId}</Text>:null}
        {sourceRow?.note?<Text style={layout.caption}>{sourceRow.note[locale]||sourceRow.note.en}</Text>:null}
        {options.length>1||hasReplacement?<Disclosure editorial title={materialText(locale,'chooseSupply',{ingredient:name})}><View style={layout.supplyActions}>{options.map(option=>
          <Button pill key={`${option.ingredientId}:${option.bottleId??''}`} label={materialText(locale,'selectSupply',{ingredient:supplyName(option)})}
            selected={binding?.ingredientId===option.ingredientId&&binding?.bottleId===option.bottleId} disabled={disabled} onPress={()=>onSelectSupply(row.rowId,option)}/>
        )}</View></Disclosure>:null}
      </View>;
    })}</View>
    <Disclosure editorial title={makingText(locale,'fullMethod')}>
      {steps.map((step,index)=><Text key={index} style={s.body}>{index+1}. {step}</Text>)}
    </Disclosure>
    <View style={{gap:12,paddingVertical:16}}><Heading level={2} style={s.sectionHeading}>{refinementText(locale,'tips')}</Heading>
      {recipe.preparation?<>
        <Text style={s.body}>{recipe.preparation.summary[locale]||recipe.preparation.summary.en}</Text>
        {recipe.preparation.gaps.map((gap,index)=><Text key={index} style={s.statusCheck}>{gap[locale]||gap.en}</Text>)}
        {recipe.preparation.cards.map(card=><Disclosure editorial key={card.id} title={card.title[locale]||card.title.en}>
          {card.inputs.map((line,index)=><Text key={`input-${index}`} style={s.body}>{line[locale]||line.en}</Text>)}
          {card.steps.map((line,index)=><Text key={`step-${index}`} style={s.body}>{index+1}. {line[locale]||line.en}</Text>)}
          {(['timing','temperature','yield'] as const).map(key=>card[key]?<Text key={key} style={s.body}>{preparationLabels[key]}: {card[key][locale]||card[key].en}</Text>:null)}
          {card.gaps.map((gap,index)=><Text key={`gap-${index}`} style={s.statusCheck}>{gap[locale]||gap.en}</Text>)}

        </Disclosure>)}
      </>:null}
      {makingTechniques.filter(item=>techniques.has(item.id)).map(item=><Disclosure editorial key={item.id} title={item.title[locale]||item.title.en}><Text style={s.body}>{item.body[locale]||item.body.en}</Text></Disclosure>)}
    </View>
  </>;
}

const layout=StyleSheet.create({
  spread:{flexDirection:'row',alignItems:'flex-start',gap:44},phone:{flexDirection:'column',gap:26,alignItems:'stretch'},
  main:{flex:1,minWidth:0,gap:16},side:{flex:1,minWidth:0,maxWidth:520,gap:7},
  phonePanel:{flexGrow:0,flexShrink:0,flexBasis:'auto',maxWidth:'100%'},
  identity:{color:colors.secondary,fontFamily:typography.body,fontSize:editorialType.control,lineHeight:22},
  back:{color:colors.accent,fontFamily:typography.body,fontSize:editorialType.control},
  progress:{flexDirection:'row',gap:4,marginTop:8,marginBottom:16},
  segment:{flex:1,height:2,backgroundColor:colors.ruleStrong},segmentActive:{backgroundColor:colors.accent},
  number:{color:colors.accent,fontFamily:typography.latinDisplay,fontStyle:'italic',fontSize:102,lineHeight:105},
  numberPhone:{fontSize:76,lineHeight:81},total:{fontSize:26,color:colors.secondary},
  title:{fontFamily:serif,color:colors.text,fontSize:57,lineHeight:66,fontWeight:'400'},
  titlePhone:{fontSize:38,lineHeight:48},completedTitle:{marginVertical:18},
  instruction:{fontFamily:typography.body,fontSize:28,lineHeight:43,color:colors.text,marginTop:8,maxWidth:650},
  instructionPhone:{fontSize:22,lineHeight:34},
  caption:{color:colors.secondary,fontSize:editorialType.metadata,lineHeight:20},
  data:{color:colors.secondary,fontSize:editorialType.dataLabel,lineHeight:22},
  actionPair:{flexDirection:'row',gap:10},action:{flex:1},completion:{gap:15},
  finish:{minHeight:44,minWidth:44,alignSelf:'flex-start',alignItems:'center',justifyContent:'center'},
  materialRow:{borderBottomWidth:1,borderColor:colors.border,paddingBottom:8,gap:4},
  materialControl:{minHeight:56,flexDirection:'row',alignItems:'center',gap:10},
  amount:{fontFamily:typography.latinDisplay,fontStyle:'italic',fontSize:19,lineHeight:24,color:colors.accent,minWidth:62},
  materialName:{color:colors.text,fontFamily:typography.body,fontSize:17,lineHeight:23},
  materialStatus:{color:colors.secondary,fontSize:editorialType.control,lineHeight:20},
  supplyActions:{gap:8},
});

export default MakingScreen;
