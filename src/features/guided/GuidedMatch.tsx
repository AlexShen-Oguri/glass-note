import React,{useRef} from 'react';
import {StyleSheet,Text,View} from 'react-native';
import type {Cocktail,Locale,MediaAsset,RecipeVersion} from '../../domain/contracts';
import {flowText} from '../../i18n/editorial-flow';
import {t} from '../../i18n/ui';
import {colors,editorialType,typography} from '../../theme/tokens';
import {PhotoFrame} from '../discovery/components';
import {motionData} from '../motion/attributes';
import {element,gsap,useGSAP} from '../motion/gsap.web';
import {useMotionEnabled} from '../motion/useMotionEnabled';
import {drinkImageFit, drinkImagePosition} from '../../media/drink-framing';

export function GuidedMatch({cocktail,version,asset,count,locale,compact}:{
  cocktail?:Cocktail;version?:RecipeVersion;asset?:MediaAsset;count:number;locale:Locale;compact:boolean;
}){
  const host=useRef<View>(null);
  const previous=useRef<{uri:string;fit:'cover'|'contain'}|undefined>(undefined);
  const enabled=useMotionEnabled();
  const uri=compact?(asset?.thumbnailUri??asset?.uri):asset?.uri;
  const ratio=compact ? 1 : 4 / 5;
  const fit=asset ? drinkImageFit(asset,ratio) : 'cover';
  useGSAP(()=>{
    const root=element(host),old=previous.current;
    previous.current=uri ? {uri,fit} : undefined;
    if(!root||!enabled||!old||!uri||uri===old.uri)return;
    const current=root.querySelector('img');
    if(!current)return;
    const ghost=document.createElement('img');
    ghost.src=old.uri;ghost.alt='';ghost.setAttribute('aria-hidden','true');ghost.dataset.guidedMatchFade='';
    Object.assign(ghost.style,{position:'absolute',inset:'0',width:'100%',height:'100%',objectFit:old.fit,
      objectPosition:drinkImagePosition,pointerEvents:'none'});
    root.append(ghost);
    let cancelled=false,tween:gsap.core.Tween|undefined;
    void current.decode().then(()=>{
      if(!cancelled)tween=gsap.to(ghost,{opacity:0,duration:.38,onComplete:()=>ghost.remove()});
    }).catch(()=>ghost.remove());
    return ()=>{cancelled=true;tween?.kill();ghost.remove();};
  },{scope:host,dependencies:[uri,fit,enabled],revertOnUpdate:true});

  const caption=<View style={[styles.caption,(compact||!cocktail)&&styles.captionCompact]}>
    <Text style={styles.label}>{flowText(locale,'closest')}</Text>
    {cocktail&&<Text style={styles.name}>{cocktail.name[locale]}</Text>}
    <Text style={styles.detail}>{[...version?.flavours.slice(0,2).map(flavour=>t(locale,`flavour.${flavour}`))??[],
      flowText(locale,'matching',{count})].join(' · ')}</Text>
  </View>;
  return <View testID="guided-match" style={[styles.panel,compact&&styles.strip]}>
    {cocktail&&<View ref={host} {...motionData({guidedMatchPhoto:cocktail.id,guidedMatchVersion:version?.id??''})}
      style={[styles.image,compact&&styles.thumbnail]}>
      <PhotoFrame asset={asset} locale={locale} ratio={ratio} thumbnail={compact} borderRadius={0}/>
    </View>}
    {caption}
  </View>;
}
const styles=StyleSheet.create({
  panel:{position:'relative',width:'100%',backgroundColor:colors.panel},
  strip:{flexDirection:'row',alignItems:'center',borderTopWidth:1,borderBottomWidth:1,borderColor:colors.border,gap:12,minHeight:80,marginVertical:10},
  image:{position:'relative',overflow:'hidden'},thumbnail:{width:76,flexShrink:0},
  caption:{position:'absolute',left:20,right:20,bottom:20,backgroundColor:colors.panel,padding:14,gap:3},
  captionCompact:{position:'relative',left:0,right:0,bottom:0,flex:1,minWidth:0,padding:4},
  label:{color:colors.accent,fontSize:editorialType.metadata,lineHeight:19},
  name:{color:colors.text,fontSize:23,lineHeight:30,fontFamily:typography.body},
  detail:{color:colors.secondary,fontSize:editorialType.metadata,lineHeight:19},
});
