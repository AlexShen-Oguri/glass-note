import React from 'react';
import {Platform, StyleSheet, Text, View, type TextProps} from 'react-native';
import type {Locale} from '../../domain/contracts';
import {colors, editorialLayout, editorialType, typography} from '../../theme/tokens';
import {motionData} from '../motion/attributes';
import {useViewport} from '../discovery/components';

/** Native heading traits and a real, leveled heading on React Native Web. */
export function Heading({level = 1, style, ...props}: TextProps & {level?: 1 | 2 | 3 | 4}) {
  const {width} = useViewport();
  const declared = StyleSheet.flatten(style);
  const minimum = width >= 1024 ? 64 : width >= 760 ? 54 : 38;
  const size = declared?.fontSize ?? minimum;
  const display = level === 1 ? {fontSize:size, lineHeight:declared?.lineHeight ?? Math.ceil(size * 1.13), fontWeight:declared?.fontWeight ?? '400' as const} : undefined;
  if(level===1&&Platform.OS==='web'){
    const {children,...rest}=props;
    return <Text {...rest} accessibilityRole="header" aria-level={level} style={[style,display,{overflow:'hidden',paddingBottom:size*.11,marginBottom:(declared?.marginBottom as number??0)-size*.11}]}><Text {...motionData({motionPart:'title-line'})} style={{display:'block'} as unknown as TextProps['style']}>{children}</Text></Text>;
  }
  return <Text {...props} style={[style, display]} accessibilityRole="header" {...(Platform.OS === 'web' ? {'aria-level': level} : {})} />;
}

export function editorialName(locale: Locale, name: string) {
  return locale === 'en' ? undefined : name;
}

export function EditorialTitle({title}: {title: string}) {
  const [first, ...rest] = title.trim().split(/\s+/);
  return <>{first}{rest.length > 0 && <Text style={styles.italic}> {rest.join(' ')}</Text>}</>;
}

export function PageHeader({latinTitle, localTitle, locale, subtitle, compact, showEnglishName}: {
  latinTitle: string;
  localTitle: string;
  locale: Locale;
  subtitle?: string;
  compact?: boolean;
  showEnglishName?: boolean;
}) {
  const {width} = useViewport();
  const size = width <= editorialLayout.phoneMax ? Math.min(60, width * .13) : width < editorialLayout.wideMin ? 76 : compact ? 84 : 100;
  const display = {fontSize: size, lineHeight: Math.ceil(size * 1.04), letterSpacing: size * -.03};
  const name = showEnglishName ? localTitle : editorialName(locale, localTitle);
  return (
    <View style={styles.pageHeader}>
      <Heading accessibilityLabel={localTitle} style={[styles.latinTitle, display]}>
        <EditorialTitle title={latinTitle} />
      </Heading>
      {name && <Text testID="editorial-local-title" style={[styles.localTitle, locale === 'zh' && styles.chineseTitle]}>{name}</Text>}
      {subtitle && <Text {...motionData({motionPart:'detail'})} style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  pageHeader: {gap: 8, paddingTop: 12, paddingBottom: 22, borderBottomWidth: 1, borderColor: colors.ruleStrong},
  latinTitle: {fontFamily: typography.latinDisplay, color: colors.accent},
  italic: {fontStyle: 'italic'},
  localTitle: {fontFamily: typography.body, color: colors.text, fontSize: 24, lineHeight: 33},
  chineseTitle: {fontFamily: typography.chineseDisplay},
  subtitle: {fontFamily: typography.body, color: colors.secondary, fontSize: editorialType.body, lineHeight: 25, maxWidth: 700},
});
