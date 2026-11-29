import React from 'react';
import {Image, type ImageSourcePropType, StyleSheet, View} from 'react-native';

const markSource = require('../../../assets/brand/mark-ink.png') as ImageSourcePropType;
const lockupSource = require('../../../assets/brand/lockup-ink.png') as ImageSourcePropType;

export function BrandMark({size, decorative = false}: {size: number; decorative?: boolean}) {
  return (
    <Image
      accessibilityElementsHidden={decorative}
      accessibilityLabel={decorative ? undefined : 'Glass Notes'}
      accessibilityRole={decorative ? undefined : 'image'}
      accessible={!decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
      resizeMode="contain"
      source={markSource}
      style={{width: size, height: size}}
    />
  );
}

export function BrandLockup() {
  return (
    <View style={styles.lockup}>
      <Image
        accessibilityLabel="Glass Notes"
        accessibilityRole="image"
        resizeMode="contain"
        source={lockupSource}
        style={styles.lockupImage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: {width: 104, height: 27.93, flexShrink: 0},
  lockupImage: {width: '100%', height: '100%'},
});
