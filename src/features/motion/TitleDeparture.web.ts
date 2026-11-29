import {gsap} from './gsap.web';
import {livePart,type RelayKind} from './choreography.web';

let departure:{overlay:HTMLElement;tween:gsap.core.Tween}|null=null;
const inheritedStyles=['color','direction','fontFamily','fontSize','fontStyle','fontWeight','letterSpacing','lineHeight','textAlign','textTransform','whiteSpace'] as const;

export function settleTitleDeparture(){departure?.tween.kill();departure?.overlay.remove();departure=null;}

/** Preserve the outgoing heading's typography while React replaces its route. */
export function captureTitleDeparture(kind:RelayKind,direction:1|-1){
  settleTitleDeparture();
  const heading=Array.from(document.querySelectorAll<HTMLElement>('[role="heading"][aria-level="1"]')).find(livePart);
  if(!heading)return;
  const box=heading.getBoundingClientRect();if(!box.width||!box.height)return;
  const overlay=heading.cloneNode(true) as HTMLElement;
  const originals=[heading,...heading.querySelectorAll<HTMLElement>('*')];
  const copies=[overlay,...overlay.querySelectorAll<HTMLElement>('*')];
  for(const [index,copy] of copies.entries()){
    const original=originals[index]!;
    const style=getComputedStyle(original);
    for(const name of inheritedStyles)copy.style[name]=style[name];
    if(index)copy.style.opacity=style.opacity;
    for(const {name} of Array.from(copy.attributes)){
      if(name==='id'||name==='role'||name.startsWith('aria-')||name.startsWith('data-motion'))copy.removeAttribute(name);
    }
  }
  Object.assign(overlay.style,{position:'fixed',left:`${box.left}px`,top:`${box.top}px`,right:'auto',bottom:'auto',width:`${box.width}px`,height:`${box.height}px`,margin:'0',transform:'none',zIndex:'6',pointerEvents:'none',willChange:'transform,opacity'});
  overlay.dataset.motionTitleDeparture='';overlay.setAttribute('aria-hidden','true');overlay.inert=true;
  document.body.appendChild(overlay);
  const tween=gsap.to(overlay,{y:(kind==='step'?-18:-28)*direction,opacity:0,duration:.24,ease:'power2.in',onComplete:()=>{overlay.remove();if(departure?.overlay===overlay)departure=null;}});
  departure={overlay,tween};
}
