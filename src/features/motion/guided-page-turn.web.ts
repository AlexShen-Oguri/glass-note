import {colors} from '../../theme/tokens';
import {gsap} from './gsap.web';

export interface GuidedPageTurn {
  reveal: () => void;
  dispose: () => void;
}

/** Keep the paper in viewport space while the covered page changes its layout and scroll. */
export function startGuidedPageTurn(
  outgoing: HTMLElement,
  onCovered: () => void,
  onComplete: () => void,
): GuidedPageTurn | undefined {
  const scroller = outgoing.closest<HTMLElement>('[data-night-scroll]');
  if (!scroller) return;
  const bounds = scroller.getBoundingClientRect();
  const top = Math.max(0, bounds.top);
  const left = Math.max(0, bounds.left);
  const width = Math.min(window.innerWidth, bounds.right) - left;
  const height = Math.min(window.innerHeight, bounds.bottom) - top;
  if (width <= 0 || height <= 0) return;

  const viewport = document.createElement('div');
  viewport.dataset.guidedPageTurn = '';
  viewport.setAttribute('aria-hidden', 'true');
  Object.assign(viewport.style, {
    position: 'fixed',
    top: `${top}px`,
    left: `${left}px`,
    width: `${width}px`,
    height: `${height}px`,
    overflow: 'hidden',
    pointerEvents: 'none',
    zIndex: '30',
  });
  const paper = document.createElement('div');
  Object.assign(paper.style, {
    position: 'absolute',
    inset: '0',
    backgroundColor: colors.background,
    boxShadow: '0 -12px 24px rgba(30,28,26,.035)',
    willChange: 'transform',
  });
  viewport.append(paper);
  document.body.append(viewport);
  gsap.set(paper, {yPercent: 103});

  const question = outgoing.querySelector<HTMLElement>('[data-guided-question]') ?? outgoing;
  let disposed = false;
  const timeline = gsap.timeline({paused: true});
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    timeline.kill();
    viewport.remove();
    gsap.set(question, {clearProps: 'transform,opacity,willChange'});
  };

  timeline
    .to(question, {y: -10, opacity: 0, duration: .5, ease: 'power3.out'}, .175)
    .to(paper, {yPercent: 0, duration: .65, ease: 'power2.inOut'}, .25)
    // Resume only after React commits the results and their scroll position under the paper.
    .addPause(.9, onCovered)
    .to(paper, {yPercent: -103, duration: .9, ease: 'power3.out'}, .9);
  timeline.eventCallback('onComplete', () => {
    dispose();
    onComplete();
  });
  gsap.ticker.tick();
  timeline.play(0);
  return {
    reveal: () => {if (!disposed) timeline.play();},
    dispose,
  };
}
