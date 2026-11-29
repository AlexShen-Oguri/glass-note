import React,{useCallback,useLayoutEffect,useRef,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {t} from '../../i18n/ui';
import {colors,editorialPill} from '../../theme/tokens';
import {motionData} from '../motion/attributes';
import {relayEntrance} from '../motion/choreography.web';
import {element,gsap} from '../motion/gsap.web';
import {useMotionStatus} from '../motion/useMotionEnabled';
import type {GuidedRevealProps} from './GuidedReveal';

type Phase='photo'|'results-enter'|'complete';

function photoFlight(from:HTMLElement,to:HTMLElement) {
  const bounds=from.getBoundingClientRect();
  const target=to.querySelector<HTMLElement>('[data-guided-result-photo]');
  const source=from.querySelector<HTMLImageElement>('img');
  if(!target||!source?.complete||!source.naturalWidth||!bounds.width||!bounds.height)return;
  const photo=document.createElement('img');
  photo.src=source.currentSrc||source.src;
  photo.alt='';
  photo.setAttribute('aria-hidden','true');
  photo.dataset.guidedPhotoFlight=from.dataset.guidedMatchPhoto??'';
  const imageStyle=getComputedStyle(source);
  Object.assign(photo.style,{position:'fixed',top:'0',left:'0',width:`${bounds.width}px`,height:`${bounds.height}px`,objectFit:imageStyle.objectFit,objectPosition:imageStyle.objectPosition,
    zIndex:'30',pointerEvents:'none',transformOrigin:'0 0',willChange:'transform, opacity'});
  const factor=Math.min(innerWidth*.8/bounds.width,innerHeight*.63/bounds.height,2.5);
  const w=bounds.width*factor,h=bounds.height*factor;
  const pose={x:(innerWidth-w)/2,y:(innerHeight-h)/2,scaleX:factor,scaleY:factor};
  gsap.set(photo,{x:bounds.left,y:bounds.top});
  document.body.append(photo);
  return {photo,pose,target};
}

/** Transfer an already visible image without adding a drawing surface. */
export function GuidedReveal({choosing,revealing,activeWindow,locale,onFinish,departure,children}:GuidedRevealProps) {
  const {ready,enabled}=useMotionStatus();
  const outgoing=useRef<View>(null),results=useRef<View>(null);
  const [phase,setPhase]=useState<Phase>(choosing||revealing?'photo':'complete');
  const [wasChoosing,setWasChoosing]=useState(choosing);
  if(wasChoosing!==choosing){
    setWasChoosing(choosing);
    if(choosing)setPhase('photo');
  }
  const played=useRef(false);
  const cancel=useRef<(()=>void)|null>(null);
  const finish=useRef(onFinish);
  finish.current=onFinish;
  const settle=useCallback(()=>{cancel.current?.();setPhase('complete');},[]);
  useLayoutEffect(()=>{
    if(choosing){played.current=false;return;}
    if(!ready||played.current)return;
    played.current=true;
    finish.current();
    if(!enabled||!activeWindow){queueMicrotask(settle);return;}
    const from=element(outgoing),to=element(results);
    if(!from||!to){queueMicrotask(settle);return;}
    const match=from.querySelector<HTMLElement>('[data-guided-match-photo]');
    const flight=match?photoFlight(match,to):undefined;
    const landing=flight?.target.getBoundingClientRect();
    let cancelled=false;
    const show=()=>{
      const target=flight?.target.querySelector('img');
      const land=()=>{if(!cancelled){flight?.photo.remove();setPhase('results-enter');}};
      if(target)void target.decode().then(land,land);else land();
    };
    gsap.ticker.tick();
    const timeline=gsap.timeline({onComplete:show}).to(from,{opacity:0,duration:.42},.08);
    if(flight&&landing){
      const {photo,pose}=flight;
      timeline.to(photo,{...pose,duration:.82,ease:'power2.inOut'},.22)
        .to(photo,{x:landing.left,y:landing.top,width:landing.width,height:landing.height,scale:1,
          opacity:.12,duration:.42,ease:'power2.inOut'},3.15);
    } else timeline.to({}, {duration:3.57},0);
    const cleanup=()=>{cancelled=true;timeline.kill();flight?.photo.remove();gsap.set(from,{clearProps:'opacity'});cancel.current=null;};
    cancel.current=cleanup;
    return cleanup;
  },[choosing,ready,enabled,activeWindow,settle]);

  useLayoutEffect(()=>{
    if(choosing)return;
    if(ready&&(!enabled||!activeWindow)){queueMicrotask(settle);return;}
    if(phase!=='results-enter')return;
    const to=element(results);
    const entrance=to&&relayEntrance(to,()=>setPhase('complete'),false,'results');
    if(!entrance)queueMicrotask(settle);
    return ()=>{entrance?.dispose();};
  },[choosing,phase,ready,enabled,activeWindow,settle]);

  // Release overlay and its observers on landing, skip and viewport interruption.
  useLayoutEffect(()=>{
    if(choosing||phase!=='photo'||!enabled)return;
    window.addEventListener('resize',settle);
    return ()=>window.removeEventListener('resize',settle);
  },[choosing,phase,enabled,settle]);

  return <View {...motionData({...(!choosing?{motionReveal:''}:{}),revealPhase:choosing?'choosing':phase})} style={styles.host}>
    {(choosing||phase==='photo')&&<View ref={outgoing} pointerEvents={choosing?'auto':'none'} {...(!choosing?{inert:true}: {})}>{departure}</View>}
    {!choosing&&<View ref={results} {...motionData({motionRevealResults:''})} style={phase==='photo'?styles.waiting:undefined}
      pointerEvents={phase==='photo'?'none':'auto'} {...(phase==='photo'?{'aria-hidden':true,inert:true}: {})}>{children}</View>}
    {!choosing&&phase!=='complete'&&<Pressable testID="guided-reveal-stage" accessibilityRole="button"
      onPress={settle} style={styles.skip}><Text style={editorialPill.label}>{t(locale,'guidedSkipAnimation')} →</Text></Pressable>}
  </View>;
}

const styles=StyleSheet.create({
  host:{position:'relative',width:'100%'},
  waiting:{position:'absolute',top:0,left:0,right:0,opacity:0},
  skip:{...editorialPill.button,position:'fixed',right:24,bottom:24,backgroundColor:colors.panel,zIndex:35} as never,
});
