import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Link,type Href} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import {collectionCountState} from '../../domain/discovery/navigation-state';
import {appNavigationText} from '../../i18n/app-navigation';
import {favoriteCopy} from '../../i18n/favorites';
import {favoriteListText} from '../../i18n/favorite-lists';
import {professionalText} from '../../i18n/professional';
import {useApp} from '../../platform/AppProvider';
import {useFavorites} from '../../platform/FavoritesProvider';
import {useLab} from '../../platform/LabProvider';
import {colors,editorialLayout,editorialType,typography} from '../../theme/tokens';
import {useViewport} from '../discovery/components';
import {ProfessionalLinks} from './ProfessionalLinks';
import {Heading,PageHeader} from './Heading';
import {NavigationPreferences} from './NavigationPreferences';
import {Button} from '../workspace/controls';
import {RuledRow, Statistic} from '../workspace/editorial';
import {usePrivateRecipes} from '../../platform/PrivateRecipesProvider';
import {tm} from '../../i18n/taste';
import {useTaste} from '../../platform/TasteProvider';
import {backupText} from '../../i18n/backup';
import {navigationStatusText} from '../../i18n/navigation-status';
import {helpText} from '../../i18n/help';
import {useBottles} from '../../platform/BottleProvider';
import {pantryText} from '../../i18n/pantry';

export function ProfessionalHomeScreen() {
  const app = useApp();
  return <SafeAreaView style={styles.screen} edges={[]}>
    <ScrollView contentContainerStyle={styles.page}><View style={styles.shell}>
      <PageHeader latinTitle="Professional Desk" localTitle={professionalText(app.locale,'title')}
        subtitle={appNavigationText(app.locale,'professionalIntro')} locale={app.locale} compact/>
      <ProfessionalLinks locale={app.locale} showHeading={false} includeIngredients/>
    </View></ScrollView>
  </SafeAreaView>;
}

export function PersonalHomeScreen() {
  const app=useApp();
  const {locale,unit,motionPaused,preferenceStorageAvailable}=app;
  const {width}=useViewport();
  const phone=width<=editorialLayout.phoneMax;
  const favorites=useFavorites(),privateRecipes=usePrivateRecipes(),taste=useTaste(),lab=useLab(),bottles=useBottles();
  const copy=favoriteCopy(locale);
  const label=(key:Parameters<typeof appNavigationText>[1])=>appNavigationText(locale,key);
  const count=(hydrated:boolean,available:boolean,value:number)=>{
    const state=collectionCountState(hydrated&&available,available);
    return state==='value'?value:label(state==='loading'?'countLoading':'countUnavailable');
  };
  const saved=favorites.versionIds.length+favorites.unknownVersionIds.length;
  const available=favorites.storageAvailable&&!favorites.error;
  const unavailableSections=[
    {failed:!available,title:copy.title,href:'/favorites'},
    {failed:!privateRecipes.storageAvailable||!!privateRecipes.error,title:backupText(locale,'privateTitle'),href:'/my-recipes'},
    {failed:!lab.storageAvailable||!!lab.error,title:professionalText(locale,'lab'),href:'/lab'},
    {failed:!!taste.error,title:tm(locale,'memoryTitle'),href:'/taste'},
  ] as const;
  const profileEntries=[
    {href:'/my-recipes',title:backupText(locale,'privateTitle'),description:navigationStatusText(locale,'privateHint'),value:count(privateRecipes.hydrated,privateRecipes.storageAvailable&&!privateRecipes.error,privateRecipes.recipes.length)},
    {href:'/taste',title:tm(locale,'memoryTitle'),description:tm(locale,'memoryHint'),value:count(taste.hydrated,!taste.error,taste.savedState.entries.length)},
    {href:'/favorites',title:copy.title,description:favorites.hydrated&&available?`${saved} ${copy.count} · ${favorites.lists.length} ${favoriteListText(locale,'listCount')}`:navigationStatusText(locale,'favoriteHint'),value:count(favorites.hydrated,available,saved)},
  ] as const;
  return <SafeAreaView style={styles.screen} edges={[]}>
    <ScrollView contentContainerStyle={[styles.page,{paddingHorizontal:phone?20:width<1200?32:64}]}>
      <View style={personal.page}>
        <PageHeader latinTitle="Your Notebook" localTitle={label('myTitle')} locale={locale} subtitle={label('myIntro')}/>
        <View style={[personal.tiles,phone&&personal.column]}>
          {profileEntries.map(({href,title,description,value})=><Link key={href} href={href} asChild>
            <Pressable accessibilityRole="link" style={StyleSheet.flatten([personal.tile,phone&&personal.tilePhone])}>
              {typeof value==='number'?<Statistic value={value} valueStyle={personal.number}/>:<Text accessibilityLiveRegion="polite" style={personal.notice}>{value}</Text>}
              <View style={personal.tileCopy}><Text style={personal.title}>{title}</Text><Text style={personal.hint}>{description}</Text></View>
              <Text aria-hidden style={personal.arrow}>↗</Text>
            </Pressable>
          </Link>)}
        </View>
        {unavailableSections.filter(item=>item.failed).map(item=><RuledRow key={item.href} style={personal.row}>
          <Text accessibilityRole="alert" style={[personal.hint,personal.warning]}>{item.title} · {navigationStatusText(locale,'storageIssue')}</Text>
          <Link href={item.href} style={personal.link}>{navigationStatusText(locale,'reviewIssue')} ↗</Link>
        </RuledRow>)}
        <View style={[personal.columns,phone&&personal.column]}>
          <View style={personal.section}>
            <Heading level={2} style={personal.sectionTitle}>{label('workbench')}</Heading>
            {(['lab','topics','bottles'] as const).map(key=><Destination key={key} href={`/${key}`}
              title={professionalText(locale,key)} description={professionalText(locale,`${key}Description`)}
              detail={key==='lab'&&lab.hydrated&&lab.storageAvailable&&!lab.error?`${lab.projects.length} ${label('labProjects')}`:key==='bottles'&&bottles.hydrated&&!bottles.error?pantryText(locale,'ownedBottles',{count:bottles.ids.length}):undefined}/>) }
          </View>
          <View style={personal.section}>
            <Heading level={2} style={personal.sectionTitle}>{label('dataSettings')}</Heading>
            <Destination href="/backup" title={backupText(locale,'title')} description={label('localDataDescription')}/>
            <RuledRow style={personal.row}><Text style={personal.settingLabel}>{label('language')}</Text><NavigationPreferences languageOnly/></RuledRow>
            <RuledRow style={personal.row}><Text style={personal.settingLabel}>{label('units')}</Text>
              <View style={personal.units}>{(['ml','oz'] as const).map(choice=><Button key={choice} pill style={personal.unit} label={choice==='ml'?'ml':'fl oz'} selected={unit===choice} onPress={()=>app.setUnit(choice)}/>)}</View>
            </RuledRow>
            <RuledRow style={personal.row}><Text style={personal.settingLabel}>{label('motion')}</Text><Button pill label={label(motionPaused?'motionPaused':'motionOn')} onPress={()=>app.setMotionPaused(!motionPaused)}/></RuledRow>
            {!preferenceStorageAvailable&&<Text accessibilityRole="alert" style={[personal.hint,personal.warning]}>{label('preferencesStorageWarning')}</Text>}
            <Destination href="/help" title={helpText(locale,'title')} description={helpText(locale,'hint')}/>
          </View>
        </View>
        <Text style={personal.note}>{label('localDataDescription')}</Text>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

function Destination({href,title,description,detail}: {href:Href;title:string;description:string;detail?:string}) {
  return <Link href={href} asChild><Pressable accessibilityRole="link"><RuledRow style={personal.row}>
    <View style={personal.tileCopy}><Text style={personal.settingLabel}>{title}</Text><Text style={personal.hint}>{description}</Text>{detail&&<Text style={personal.hint}>{detail}</Text>}</View>
    <Text aria-hidden style={personal.arrow}>↗</Text>
  </RuledRow></Pressable></Link>;
}

const personal=StyleSheet.create({
  page:{width:'100%',maxWidth:1312,alignSelf:'center',paddingTop:20,gap:28},
  tiles:{flexDirection:'row',gap:18},
  tile:{flexGrow:1,flexBasis:0,minWidth:0,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:18,borderTopWidth:1,borderBottomWidth:1,borderColor:colors.border},
  tilePhone:{flexGrow:0,flexBasis:'auto',minHeight:88},
  tileCopy:{flex:1,minWidth:0,gap:4},number:{fontSize:58,lineHeight:64},
  title:{fontFamily:typography.body,fontSize:24,lineHeight:31,color:colors.text},
  hint:{color:colors.secondary,fontSize:editorialType.control,lineHeight:21},
  notice:{color:colors.secondary,fontSize:editorialType.control,maxWidth:105},
  columns:{flexDirection:'row',alignItems:'flex-start',gap:40},column:{flexDirection:'column',alignItems:'stretch'},
  section:{flex:1,minWidth:0},sectionTitle:{fontFamily:typography.body,fontSize:30,lineHeight:38,color:colors.text,paddingBottom:13,borderBottomWidth:1,borderColor:colors.ruleStrong},
  row:{justifyContent:'space-between'},settingLabel:{color:colors.text,fontSize:editorialType.dataValue,lineHeight:25,fontFamily:typography.body,flexShrink:1},
  warning:{color:colors.danger,flexShrink:1},link:{color:colors.accent,fontSize:editorialType.control},
  units:{flexDirection:'row',gap:6},unit:{width:65},arrow:{color:colors.accent,fontSize:20,lineHeight:24},
  note:{color:colors.secondary,fontSize:editorialType.metadata,lineHeight:21,paddingTop:13,borderTopWidth:1,borderColor:colors.border},
});

const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:'transparent'},
  page:{flexGrow:1,paddingHorizontal:26,paddingBottom:64},
  shell:{width:'100%',maxWidth:1100,alignSelf:'center'},
});
