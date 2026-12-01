import type React from 'react';
import type {Locale} from '../../domain/contracts';

export interface GuidedRevealProps {
  choosing: boolean;
  revealing: boolean;
  activeWindow: boolean;
  locale: Locale;
  onFinish: () => void;
  onCovered: () => void;
  departure: React.ReactNode;
  children: React.ReactNode;
}

export * from './GuidedReveal.web';
