import React, {useCallback, useLayoutEffect, useRef, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {t} from '../../i18n/ui';
import {colors, editorialPill} from '../../theme/tokens';
import {motionData} from '../motion/attributes';
import {element} from '../motion/gsap.web';
import {startGuidedPageTurn, type GuidedPageTurn} from '../motion/guided-page-turn.web';
import {useMotionStatus} from '../motion/useMotionEnabled';
import type {GuidedRevealProps} from './GuidedReveal';

type Phase = 'cover' | 'results-enter' | 'complete';

export function GuidedReveal({choosing, revealing, activeWindow, locale, onFinish, onCovered, departure, children}: GuidedRevealProps) {
  const {ready, enabled} = useMotionStatus();
  const outgoing = useRef<View>(null);
  const turn = useRef<GuidedPageTurn | undefined>(undefined);
  const callbacks = useRef({onFinish, onCovered});
  callbacks.current = {onFinish, onCovered};
  const played = useRef(!choosing && !revealing);
  const prepared = useRef(false);
  const [phase, setPhase] = useState<Phase>(choosing || revealing ? 'cover' : 'complete');
  const [wasChoosing, setWasChoosing] = useState(choosing);
  if (wasChoosing !== choosing) {
    setWasChoosing(choosing);
    if (choosing) setPhase('cover');
  }

  const prepareResults = useCallback(() => {
    if (prepared.current) return;
    prepared.current = true;
    callbacks.current.onCovered();
  }, []);

  const settle = useCallback(() => {
    turn.current?.dispose();
    turn.current = undefined;
    prepareResults();
    setPhase('complete');
  }, [prepareResults]);

  useLayoutEffect(() => {
    if (choosing) {
      played.current = false;
      prepared.current = false;
      return;
    }
    if (!ready || played.current) return;
    played.current = true;
    callbacks.current.onFinish();
    if (!enabled || !activeWindow) {
      queueMicrotask(settle);
      return;
    }
    const from = element(outgoing);
    const controller = from && startGuidedPageTurn(from, () => setPhase('results-enter'), () => {
      turn.current = undefined;
      setPhase('complete');
    });
    if (!controller) {
      queueMicrotask(settle);
      return;
    }
    turn.current = controller;
    return () => {
      controller.dispose();
      if (turn.current === controller) turn.current = undefined;
    };
  }, [choosing, ready, enabled, activeWindow, settle]);

  useLayoutEffect(() => {
    if (choosing) return;
    if (ready && (!enabled || !activeWindow)) {
      queueMicrotask(settle);
      return;
    }
    if (phase === 'results-enter') {
      prepareResults();
      turn.current?.reveal();
    }
  }, [choosing, phase, ready, enabled, activeWindow, prepareResults, settle]);

  useLayoutEffect(() => {
    if (choosing || phase === 'complete' || !enabled) return;
    window.addEventListener('resize', settle);
    window.addEventListener('wheel', settle, {passive: true});
    window.addEventListener('touchmove', settle, {passive: true});
    return () => {
      window.removeEventListener('resize', settle);
      window.removeEventListener('wheel', settle);
      window.removeEventListener('touchmove', settle);
    };
  }, [choosing, phase, enabled, settle]);

  const waiting = phase === 'cover';
  return <View {...motionData({...(!choosing ? {motionReveal: ''} : {}), revealPhase: choosing ? 'choosing' : phase})} style={styles.host}>
    {(choosing || waiting) && <View ref={outgoing} pointerEvents={choosing ? 'auto' : 'none'} {...(!choosing ? {inert: true} : {})}>{departure}</View>}
    {!choosing && <View {...motionData({motionRevealResults: ''})} style={waiting ? styles.waiting : undefined}
      pointerEvents={waiting ? 'none' : 'auto'} {...(waiting ? {'aria-hidden': true, inert: true} : {})}>{children}</View>}
    {!choosing && phase !== 'complete' && <Pressable testID="guided-reveal-stage" accessibilityRole="button"
      onPress={settle} style={styles.skip}><Text style={editorialPill.label}>{t(locale, 'guidedSkipAnimation')} →</Text></Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  host: {position: 'relative', width: '100%'},
  waiting: {position: 'absolute', top: 0, left: 0, right: 0, opacity: 0},
  skip: {...editorialPill.button, position: 'fixed', right: 24, bottom: 24, backgroundColor: colors.panel, zIndex: 35} as never,
});
