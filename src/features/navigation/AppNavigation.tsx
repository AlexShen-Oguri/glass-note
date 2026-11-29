import React, {useEffect, useState} from 'react';
import {Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import {Link, useGlobalSearchParams, usePathname} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';

import type {PrimaryNavigationSection} from '../../domain/discovery/navigation-state';
import {primarySectionForPath, shouldShowPrimaryNavigation} from '../../domain/discovery/navigation-state';
import {appNavigationText, type AppNavigationKey} from '../../i18n/app-navigation';
import {useApp} from '../../platform/AppProvider';
import {colors, editorialLayout, editorialType, radii, typography} from '../../theme/tokens';
import {BrandLockup, BrandMark} from '../brand/BrandIdentity';
import {focusDiscoverySearch, useViewport} from '../discovery/components';
import {NavigationIcon} from './NavigationIcon';
import {NavigationPreferences} from './NavigationPreferences';

interface NavigationItem {
  key: PrimaryNavigationSection;
  labelKey: AppNavigationKey;
  href: '/' | '/pantry' | '/professional' | '/my';
}

const items: readonly NavigationItem[] = [
  {key: 'explore', labelKey: 'home', href: '/'},
  {key: 'cabinet', labelKey: 'cabinet', href: '/pantry'},
  {key: 'professional', labelKey: 'professional', href: '/professional'},
  {key: 'my', labelKey: 'my', href: '/my'},
];

function PrimaryLinks({phone, condensed, selected, pathname}: {
  phone: boolean;
  condensed?: boolean;
  selected: PrimaryNavigationSection | null;
  pathname: string;
}) {
  const {locale} = useApp();
  return (
    <View role="navigation" accessibilityLabel={appNavigationText(locale, 'primaryNavigation')}
      style={[styles.links, phone ? styles.tabBar : styles.mastheadLinks, condensed && styles.condensedLinks]}>
      {items.map(item => {
        const active = item.key === selected;
        const label = appNavigationText(locale, item.labelKey);
        return (
          <Link key={item.key} href={item.href} asChild>
            <Pressable accessibilityRole="link" accessibilityLabel={label}
              accessibilityState={Platform.OS === 'web' ? undefined : {selected: active}}
              aria-current={active ? pathname === item.href ? 'page' : 'location' : undefined}
              style={StyleSheet.flatten([styles.item, phone ? styles.tab : styles.mastheadItem])}>
              {phone && <NavigationIcon name={item.key} active={active} />}
              <Text numberOfLines={phone ? 2 : 1} style={[styles.label, phone ? styles.tabLabel : styles.mastheadLabel, condensed && styles.condensedLabel, active && styles.activeLabel]}>
                {label}
              </Text>
              {!phone && active && <View pointerEvents="none" style={styles.indicator} />}
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}

export function AppNavigation({placement}: {placement: 'header' | 'footer'}) {
  const pathname = usePathname();
  const {from} = useGlobalSearchParams<{from?: string | string[]}>();
  const {locale} = useApp();
  const {width} = useViewport();
  const [queryReady, setQueryReady] = useState(false);
  useEffect(() => setQueryReady(true), []);
  const phone = width <= editorialLayout.phoneMax;
  const wide = width >= editorialLayout.wideMin;
  const condensed = !phone && width < 840;
  const showLinks = pathname === '/' || shouldShowPrimaryNavigation(pathname);
  const selected = pathname === '/' ? 'explore' : primarySectionForPath(pathname, queryReady ? (Array.isArray(from) ? from[0] : from) : undefined);

  if (placement === 'footer') {
    if (!phone || !showLinks) return null;
    return <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.footer}>
      <PrimaryLinks phone selected={selected} pathname={pathname} />
    </SafeAreaView>;
  }

  const searchLabel = appNavigationText(locale, 'searchRecipes');
  const gutter = phone || condensed ? (width < 340 ? 16 : editorialLayout.gutter.phone)
    : wide ? editorialLayout.gutter.wide : editorialLayout.gutter.middle;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.header}>
      <View role="banner" testID="night-toolbar" style={[styles.masthead, {paddingHorizontal: gutter}, phone && styles.phoneMasthead, condensed && styles.condensedMasthead, wide && styles.wideMasthead]}>
        <Link href="/" asChild>
          <Pressable accessibilityRole="link" accessibilityLabel={appNavigationText(locale, 'returnHome')}
            style={styles.logo}>
            {width < 340 ? <BrandMark size={27} decorative /> : <BrandLockup />}
          </Pressable>
        </Link>
        {!phone && showLinks && <PrimaryLinks phone={false} condensed={condensed} selected={selected} pathname={pathname} />}
        <View style={[styles.tools, wide && styles.wideTools]}>
          <Link href={{pathname: '/discover', params: {search: '1'}}} asChild>
            <Pressable accessibilityRole="link" accessibilityLabel={appNavigationText(locale, 'searchRecipes')}
              onPress={event => {
                if (pathname !== '/discover') return;
                event.preventDefault();
                focusDiscoverySearch();
              }}
              style={StyleSheet.flatten([styles.search, wide && styles.searchWide])}>
              <NavigationIcon name="search" />
              {wide && <Text style={styles.searchLabel}>{searchLabel}</Text>}
            </Pressable>
          </Link>
          <NavigationPreferences />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {backgroundColor: colors.background, zIndex: 2},
  masthead: {minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 18, borderBottomWidth: 1, borderColor: colors.border},
  phoneMasthead: {minHeight: 58, gap: 8},
  condensedMasthead: {gap: 12},
  wideMasthead: {minHeight: 80, gap: 30},
  logo: {minWidth: editorialLayout.touchTarget, minHeight: editorialLayout.touchTarget, flexShrink: 0, justifyContent: 'center'},
  links: {flexDirection: 'row', alignItems: 'stretch'},
  mastheadLinks: {paddingLeft: 17, gap: 10, borderLeftWidth: 1, borderColor: colors.ruleStrong, flexShrink: 1},
  condensedLinks: {paddingLeft: 12, gap: 8},
  footer: {backgroundColor: colors.background, borderTopWidth: 1, borderColor: colors.border, zIndex: 2},
  tabBar: {paddingHorizontal: 6, paddingVertical: 3},
  item: {minHeight: editorialLayout.touchTarget, alignItems: 'center', justifyContent: 'center', minWidth: 0},
  mastheadItem: {position: 'relative', minWidth: editorialLayout.touchTarget, paddingHorizontal: 6},
  tab: {flex: 1, gap: 4, minHeight: 52, paddingHorizontal: 2},
  label: {color: colors.secondary, textAlign: 'center'},
  tabLabel: {fontFamily: typography.body, fontWeight: '400', fontSize: editorialType.compactControl, lineHeight: 15},
  mastheadLabel: {fontFamily: typography.body, fontWeight: '400', fontSize: editorialType.navigation, lineHeight: 24},
  condensedLabel: {fontSize: editorialType.body, lineHeight: 22},
  activeLabel: {color: colors.accent},
  indicator: {position: 'absolute', bottom: 0, left: 6, right: 6, height: 2, backgroundColor: colors.accent},
  tools: {flexDirection: 'row', alignItems: 'center', marginLeft: 'auto', flexShrink: 0, gap: 4},
  wideTools: {flexShrink: 1, gap: 14},
  search: {width: editorialLayout.touchTarget, minHeight: editorialLayout.touchTarget, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', backgroundColor: colors.panel},
  searchWide: {width: 270, minWidth: 144, flexShrink: 1, paddingHorizontal: 14, gap: 8, justifyContent: 'flex-start', borderWidth: 1, borderColor: colors.controlBorder},
  searchLabel: {color: colors.secondary, fontFamily: typography.body, flexShrink: 1, fontSize: editorialType.control, lineHeight: 20},
});
