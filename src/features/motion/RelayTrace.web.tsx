import React,{useRef} from 'react';
import {colors} from '../../theme/tokens';
import {useViewport} from '../discovery/components';
import {gsap,useGSAP} from './gsap.web';
import {subscribeRelayTrace} from './choreography.web';
import {useMotionEnabled} from './useMotionEnabled';
/** One orbital stroke accompanies the relay, including local result recomposition. */
export function RelayTrace(){
  const svg=useRef<SVGSVGElement>(null),path=useRef<SVGPathElement>(null),timeline=useRef<gsap.core.Timeline|null>(null);
  const {width,height}=useViewport(),enabled=useMotionEnabled();
  useGSAP((_context,contextSafe)=>{
    const node=svg.current,line=path.current;if(!node||!line||!enabled||!contextSafe)return;
    const length=line.getTotalLength();
    const play=contextSafe(()=>{
      timeline.current?.kill();gsap.set(line,{strokeDasharray:length,strokeDashoffset:length});
      timeline.current=gsap.timeline().fromTo(node,{opacity:0},{opacity:.22,duration:.14,ease:'sine.out'},0)
        .to(line,{strokeDashoffset:0,duration:.71,ease:'power2.inOut'},0)
        .to(node,{opacity:0,duration:.18,ease:'sine.in'},.67);
    });
    play();return subscribeRelayTrace(play);
  },{scope:svg,dependencies:[enabled,width,height],revertOnUpdate:true});
  return <svg ref={svg} aria-hidden="true" data-motion-relay-trace="" viewBox={`0 0 ${width} ${height}`} style={{position:'fixed',inset:0,width:'100%',height:'100%',pointerEvents:'none',opacity:0,zIndex:3}}><path ref={path} d={`M ${width*.48} ${height*.72} C ${width*.58} ${height*.68}, ${width*.64} ${height*.27}, ${width*.86} ${height*.37}`} fill="none" stroke={colors.accent} strokeWidth="1"/></svg>;
}
