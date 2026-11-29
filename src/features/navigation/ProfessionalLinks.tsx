import React, {useRef} from 'react';
import {Platform, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Link} from 'expo-router';

import type {Locale} from '../../domain/contracts';
import {professionalText, type ProfessionalKey} from '../../i18n/professional';
import {colors, editorialType} from '../../theme/tokens';
import {lib} from '../../i18n/library';
import {nav} from '../../i18n/navigation';
import {serif} from '../discovery/components';
import {Heading} from './Heading';

export type ProfessionalSection = 'lab' | 'topics' | 'bottles' | 'ingredients';
export type ProfessionalLinksVariant = 'full' | 'compact' | 'nav';

export interface ProfessionalLinksProps {
  locale: Locale;
  variant?: ProfessionalLinksVariant;
  selected?: ProfessionalSection;
  showHeading?: boolean;
  includeIngredients?: boolean;
}

interface Destination {
  key: ProfessionalSection;
  route: '/lab' | '/topics' | '/bottles' | '/ingredients';
  titleKey: ProfessionalKey;
  descriptionKey: ProfessionalKey;
}

const destinations: readonly Destination[] = [
  {key: 'lab', route: '/lab', titleKey: 'lab', descriptionKey: 'labDescription'},
  {key: 'topics', route: '/topics', titleKey: 'topics', descriptionKey: 'topicsDescription'},
  {key: 'bottles', route: '/bottles', titleKey: 'bottles', descriptionKey: 'bottlesDescription'},
];

export function ProfessionalLinks({locale, variant = 'full', selected, showHeading = true, includeIngredients = false}: ProfessionalLinksProps) {
  const compact = variant === 'compact';
  const navigation = variant === 'nav';
  const tabsRef=useRef<ScrollView>(null);
  const currentX=useRef(0);
  const revealCurrent=()=>tabsRef.current?.scrollTo({x:currentX.current,animated:false});

  const links = destinations.map(item=>({
    key: item.key, route: item.route, title: professionalText(locale,item.titleKey), description: professionalText(locale,item.descriptionKey),
  }));
  if (includeIngredients) links.push({key:'ingredients',route:'/ingredients',title:lib(locale,'library'),description:nav(locale,'libraryDescription')});

  if (navigation) return <View {...(Platform.OS === 'web' ? {role:'navigation' as const} : {})} accessibilityLabel={professionalText(locale,'title')} style={styles.navigationSection}>
    <ScrollView ref={tabsRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} onContentSizeChange={revealCurrent} onLayout={revealCurrent}>
      {links.map(item=><Link key={item.key} href={item.route} asChild><Pressable accessibilityRole="link" accessibilityState={Platform.OS==='web'?undefined:{selected:item.key===selected}} {...(Platform.OS==='web'?{'aria-current':item.key===selected?'page' as const:undefined}:{})} onLayout={event=>{if(item.key===selected){currentX.current=event.nativeEvent.layout.x;revealCurrent();}}} style={StyleSheet.flatten([styles.tab,item.key===selected&&styles.activeTab])}><Text style={[styles.tabText,item.key===selected&&{color:colors.accent}]}>{item.title}</Text></Pressable></Link>)}
    </ScrollView>
  </View>;

  return <View style={styles.section}>
    {showHeading&&<View style={styles.heading}>
      <Heading level={2} style={styles.title}>{professionalText(locale,'title')}</Heading>
      <Text style={styles.description}>{professionalText(locale,'description')}</Text>
    </View>}
    <View style={styles.cards}>
      {links.map(({key,route,title,description})=><Link key={key} href={route} asChild><Pressable
        accessibilityRole="link" accessibilityLabel={`${title}. ${description}`}
        style={StyleSheet.flatten([styles.card,compact&&styles.compactCard])}>
        <View style={styles.cardCopy}>
          <Text style={[styles.cardTitle,compact&&styles.compactCardTitle]}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
        </View>
        <Text aria-hidden style={styles.arrow}>↗</Text>
      </Pressable></Link>)}
    </View>
  </View>;
}

export default ProfessionalLinks;

const styles = StyleSheet.create({
  section: {width:'100%',marginTop:24,gap:14},
  navigationSection: {flex:1,minWidth:0},
  tabs:{gap:8,alignItems:'center'},
  tab:{minWidth:44,minHeight:44,paddingHorizontal:8,alignItems:'center',justifyContent:'center',borderBottomWidth:2,borderBottomColor:'transparent'},
  activeTab:{borderBottomColor:colors.accent},
  tabText:{fontSize:editorialType.control,lineHeight:22,color:colors.secondary},
  heading:{gap:4},
  title:{fontFamily:serif,fontSize:23,lineHeight:30,color:colors.text},
  description:{fontSize:editorialType.control,lineHeight:22,color:colors.secondary,maxWidth:620},
  cards:{borderTopWidth:1,borderColor:colors.border},
  card:{minHeight:102,paddingVertical:18,borderBottomWidth:1,borderColor:colors.border,flexDirection:'row',alignItems:'center',gap:18},
  compactCard:{minHeight:84,paddingVertical:14},
  cardCopy:{flex:1,minWidth:0,gap:4},
  cardTitle:{fontFamily:serif,fontSize:28,lineHeight:36,color:colors.text},
  compactCardTitle:{fontSize:22,lineHeight:30},
  arrow:{color:colors.accent,fontSize:22,lineHeight:26},
});
