import {Asset} from 'expo-asset';
import type {dailyCoverIds} from '../content/daylight-covers';

interface DailyCover {
  wide: string;
  tall: string;
}

export const daylightAssets: Record<(typeof dailyCoverIds)[number], DailyCover> = {
  'amaretto-sour': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/amaretto-sour-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/amaretto-sour-tall.jpg')).uri,
  },
  'americano': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/americano-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/americano-tall.jpg')).uri,
  },
  'aviation': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/aviation-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/aviation-tall.jpg')).uri,
  },
  'bees-knees': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/bees-knees-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/bees-knees-tall.jpg')).uri,
  },
  'boulevardier': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/boulevardier-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/boulevardier-tall.jpg')).uri,
  },
  'clover-club': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/clover-club-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/clover-club-tall.jpg')).uri,
  },
  'corpse-reviver-2': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/corpse-reviver-2-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/corpse-reviver-2-tall.jpg')).uri,
  },
  'daiquiri': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/daiquiri-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/daiquiri-tall.jpg')).uri,
  },
  'dark-n-stormy': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/dark-n-stormy-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/dark-n-stormy-tall.jpg')).uri,
  },
  'espresso-martini': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/espresso-martini-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/espresso-martini-tall.jpg')).uri,
  },
  'french-75': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/french-75-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/french-75-tall.jpg')).uri,
  },
  'gimlet': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/gimlet-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/gimlet-tall.jpg')).uri,
  },
  'gin-fizz': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/gin-fizz-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/gin-fizz-tall.jpg')).uri,
  },
  'gin-sour': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/gin-sour-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/gin-sour-tall.jpg')).uri,
  },
  'jungle-bird': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/jungle-bird-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/jungle-bird-tall.jpg')).uri,
  },
  'last-word': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/last-word-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/last-word-tall.jpg')).uri,
  },
  'mai-tai': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/mai-tai-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/mai-tai-tall.jpg')).uri,
  },
  'manhattan': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/manhattan-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/manhattan-tall.jpg')).uri,
  },
  'margarita': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/margarita-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/margarita-tall.jpg')).uri,
  },
  'mojito': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/mojito-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/mojito-tall.jpg')).uri,
  },
  'negroni': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/negroni-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/negroni-tall.jpg')).uri,
  },
  'old-fashioned': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/old-fashioned-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/old-fashioned-tall.jpg')).uri,
  },
  'paloma': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/paloma-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/paloma-tall.jpg')).uri,
  },
  'paper-plane': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/paper-plane-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/paper-plane-tall.jpg')).uri,
  },
  'penicillin': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/penicillin-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/penicillin-tall.jpg')).uri,
  },
  'pina-colada': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/pina-colada-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/pina-colada-tall.jpg')).uri,
  },
  'sidecar': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/sidecar-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/sidecar-tall.jpg')).uri,
  },
  'tom-collins': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/tom-collins-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/tom-collins-tall.jpg')).uri,
  },
  'whiskey-sour': {
    wide: Asset.fromModule(require('../../assets/daylight/hero/whiskey-sour-wide.jpg')).uri,
    tall: Asset.fromModule(require('../../assets/daylight/hero/whiskey-sour-tall.jpg')).uri,
  },
};
