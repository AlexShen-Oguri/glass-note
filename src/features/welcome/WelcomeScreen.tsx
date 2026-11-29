import React, {useEffect, useRef, useState} from 'react';
import {Image, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Link, router, useIsFocused, usePathname} from 'expo-router';
import {media} from '../../media';
import {useApp} from '../../platform/AppProvider';
import {editorialText} from '../../i18n/editorial';
import {recipeCategoryText} from '../../i18n/recipe-categories';
import {t} from '../../i18n/ui';
import {colors, editorialLayout, editorialType, typography} from '../../theme/tokens';
import {PhotoFrame, useViewport} from '../discovery/components';
import {archiveCandidates, useDailyCover} from '../discovery/useDailyCover';
import {useSceneTransition} from '../motion/SceneTransition';
import {motionData} from '../motion/attributes';
import {Heading,editorialName} from '../navigation/Heading';
import {RoundPrimaryButton} from '../workspace/controls';
import {DrinkName} from '../names/OriginalName';

function drawArchive(coverId?: string) {
  const pool = archiveCandidates.filter(cocktail => cocktail.id !== coverId);
  return Array.from({length: Math.min(3, pool.length)}, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]!);
}

export default function WelcomeScreen() {
  const {locale, dispatchGuided} = useApp();
  const {run} = useSceneTransition();
  const {width} = useViewport();
  const {day, coverId, cover, coverAsset} = useDailyCover();
  const focused = useIsFocused();
  const pathname = usePathname();
  const phone = width <= editorialLayout.phoneMax;
  const wide = width >= editorialLayout.wideMin;
  const gutter = phone ? 20 : wide ? 64 : 36;
  const titleSize = phone ? Math.min(width * .222, 104) : Math.min(width * .128, 184);
  const titleMeasure = {fontSize: titleSize, lineHeight: Math.round(titleSize * .93), letterSpacing: titleSize * -.035};
  const [archive, setArchive] = useState(() => drawArchive(coverId));
  const previousFocus = useRef(focused);
  const archiveCover = useRef(coverId);
  const returning = useRef(false);
  useEffect(() => {
    if (!focused && pathname !== '/' && !pathname.startsWith('/cocktails/')) returning.current = false;
    if (focused && (archiveCover.current !== coverId || (!previousFocus.current && !returning.current))) {
      archiveCover.current = coverId;
      setArchive(drawArchive(coverId));
    }
    if (focused) returning.current = false;
    previousFocus.current = focused;
  }, [focused, pathname, coverId]);

  const customize = () => run(() => {
    dispatchGuided({type:'restart'});
    router.push('/customize');
  }, {label:'一杯'});
  const coverAction = <View {...motionData({motionPart:'entry',nightEntry:'01'})}
    style={[styles.callToAction,phone ? {left:gutter,bottom:25} : {right:gutter}]}>
    <RoundPrimaryButton label={t(locale,'customizeMode')} onPress={customize} compact={phone} diameter={phone ? 96 : undefined} testID="daily-cover-action"/>
  </View>;
  const editionDate = new Date(day * 86_400_000);
  const date = locale === 'zh'
    ? `${editionDate.getUTCMonth()+1} 月 ${editionDate.getUTCDate()} 日`
    : new Intl.DateTimeFormat(locale,{timeZone:'UTC',month:'long',day:'numeric'}).format(editionDate);

  return (
    <View {...motionData({nightHome: ''})} style={styles.screen}>
      <ScrollView {...motionData({nightScroll: ''})} contentContainerStyle={styles.page}>
        <View {...motionData({sceneContent: ''})} testID="night-home-copy">
          <View style={[styles.hero, phone ? styles.heroPhone : {minHeight: wide ? 646 : 565}]}>
            {!phone && cover && coverAsset && <View style={[styles.scene, styles.sceneDesktop, !wide && styles.sceneMiddle]}>
              <Image source={{uri: coverAsset.wide}} resizeMode="cover" style={StyleSheet.absoluteFill} accessibilityLabel={t(locale,'aiImage')} />
              <View pointerEvents="none" style={styles.photoFade} />
            </View>}
            <View style={[styles.heroCopy, {paddingHorizontal:gutter}, phone ? styles.heroCopyPhone : styles.heroCopyDesktop]}>
              <Text {...motionData({motionPart:'kicker'})} style={styles.edition} testID="daily-edition">
                {date}{cover&&' · '}{editorialName(locale,editorialText(locale,'tonight'))}{cover && locale!=='en' && (locale==='zh'?'：':': ')}{cover?.name[locale]}
              </Text>
              <View {...motionData({motionHeading:'home'})} testID="night-home-title" accessibilityRole="header" aria-level={1}
                accessibilityLabel="Tonight’s Glass" style={[styles.title, phone && styles.titlePhone]}>
                <Text {...motionData({motionPart:'title-line'})} style={[styles.titleLine,titleMeasure]}>Tonight’s</Text>
                <Text {...motionData({motionPart:'title-line'})} style={[styles.titleLine,styles.titleItalic,titleMeasure]}>Glass</Text>
              </View>
              {cover && <>
                <Text {...motionData({motionPart:'detail'})} style={[styles.lead,phone && styles.leadPhone]}>{cover.description[locale]}</Text>
                <Link href={{pathname:'/cocktails/[id]',params:{id:cover.id,version:cover.defaultVersionId,from:'welcome',cover:'1'}} as never} asChild>
                  <Pressable accessibilityRole="link" style={styles.coverLink} testID="daily-cover-link">
                    <Text style={styles.coverLinkText}>{editorialText(locale,'coverLink',cover.name[locale])} →</Text>
                  </Pressable>
                </Link>
              </>}
            </View>
            {phone && cover && coverAsset ? <View style={styles.phoneCover}>
              <View testID="daily-cover-photo" style={[styles.scene,styles.scenePhone]}>
                <Image source={{uri:coverAsset.tall}} resizeMode="cover"
                  style={[styles.tallCover,{height:width * 1.5,bottom:-width * .15}]} accessibilityLabel={t(locale,'aiImage')}/>
              </View>
              {coverAction}
            </View> : phone ? <View style={styles.noCoverAction}>{coverAction}</View> : coverAction}
          </View>

          <View style={[styles.afterCover,wide&&styles.afterCoverWide,{paddingHorizontal:gutter}]}>
            <View style={styles.archiveSection}>
            <View style={styles.archiveHeader}>
              <Heading level={2} style={styles.archiveHeading} accessibilityLabel={editorialText(locale,'archive')}>Archive</Heading>
              <Text style={styles.archiveLocal}>{locale!=='en'&&`${editorialText(locale,'archive')} · `}{editorialText(locale,'archiveHint')}</Text>
            </View>
            <View {...motionData({motionPart:'archive'})} style={[styles.archive,phone && styles.archivePhone]}>
              {archive.map(cocktail => (
                <Link key={cocktail.id} href={{pathname:'/cocktails/[id]',params:{id:cocktail.id,version:cocktail.defaultVersionId,from:'welcome'}} as never} asChild>
                  <Pressable onPress={() => {returning.current = true;}} accessibilityRole="link"
                    accessibilityLabel={`${cocktail.name[locale]}. ${t(locale,'viewRecipe')}`} style={styles.archiveLink}>
                    <View {...motionData({motionPhoto:cocktail.id})} style={styles.archivePhoto}>
                      <PhotoFrame asset={media[cocktail.id]} locale={locale} ratio={4 / 5} thumbnail={phone} borderRadius={0}/>
                    </View>
                    <DrinkName cocktail={cocktail} locale={locale} style={[styles.archiveLabel,phone && styles.archiveLabelPhone]}/>
                  </Pressable>
                </Link>
              ))}
            </View>
            </View>

            <View style={[styles.entries,wide&&styles.entriesWide]}>
              <Link href="/discover" asChild>
                <Pressable {...motionData({motionPart:'entry',nightEntry:'02'})} accessibilityRole="link"
                  accessibilityLabel={t(locale,'browseMode')} style={styles.entry}>
                  <Entry index="01" title={t(locale,'browseMode')} description={t(locale,'browseDescription')} />
                </Pressable>
              </Link>
              <Link href="/topics" asChild>
                <Pressable {...motionData({motionPart:'entry',nightEntry:'03'})} accessibilityRole="link"
                  accessibilityLabel={recipeCategoryText(locale,'topics')} style={styles.entry}>
                  <Entry index="02" title={recipeCategoryText(locale,'topics')} description={recipeCategoryText(locale,'topicsHint')} />
                </Pressable>
              </Link>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Entry({index,title,description}: {index:string;title:string;description:string}) {
  return <>
    <Text aria-hidden style={styles.entryIndex}>{index}</Text>
    <View style={styles.entryCopy}>
      <Text style={styles.entryTitle}>{title}</Text>
      <Text style={styles.entryDescription}>{description}</Text>
    </View>
    <Text aria-hidden style={styles.entryArrow}>→</Text>
  </>;
}

const styles = StyleSheet.create({
  screen: {flex:1,backgroundColor:colors.background},
  page: {flexGrow:1,paddingBottom:48},
  hero: {position:'relative',justifyContent:'flex-start',overflow:'hidden'},
  heroPhone: {paddingBottom:12},
  scene: {backgroundColor:colors.background,overflow:'hidden'},
  sceneDesktop: {position:'absolute',top:0,bottom:0,right:0,width:'78%',maxWidth:1250,
    maskImage:'linear-gradient(to bottom, black 82%, transparent)' } as never,
  sceneMiddle: {width:'82%'},
  phoneCover: {position:'relative',marginTop:2},
  noCoverAction: {minHeight:130,position:'relative'},
  scenePhone: {aspectRatio:1.04,maskImage:'linear-gradient(to bottom, transparent, black 44px, black 91%, transparent)'} as never,
  tallCover: {position:'absolute',left:0,right:0,width:'100%'},
  photoFade: {position:'absolute',top:0,bottom:0,left:0,width:'43%',
    backgroundImage:`linear-gradient(90deg, ${colors.background} 5%, transparent)`} as never,
  heroCopy: {position:'relative',alignItems:'flex-start',paddingTop:32},
  heroCopyPhone: {paddingTop:22},
  heroCopyDesktop: {width:'57%',paddingTop:52,paddingBottom:36},
  edition: {fontFamily:typography.body,fontSize:17,lineHeight:25,color:colors.text,marginBottom:17},
  title: {paddingBottom:14},
  titlePhone: {paddingBottom:10},
  titleLine: {fontFamily:typography.latinDisplay,color:colors.accent,fontWeight:'400'},
  titleItalic: {fontStyle:'italic'},
  lead: {fontFamily:typography.body,fontSize:20,lineHeight:31,color:colors.text,maxWidth:505,paddingTop:12},
  leadPhone: {fontSize:16,lineHeight:24,paddingTop:2},
  coverLink: {minHeight:44,justifyContent:'center',borderBottomWidth:1,borderColor:colors.ruleStrong,marginTop:8},
  coverLinkText: {fontFamily:typography.body,fontSize:16,lineHeight:23,color:colors.accent},
  callToAction: {position:'absolute',bottom:33,zIndex:1},
  afterCover: {paddingTop:24,gap:20},
  afterCoverWide: {flexDirection:'row',gap:56},
  archiveSection: {flex:2,minWidth:0},
  archiveHeader: {flexDirection:'row',alignItems:'baseline',flexWrap:'wrap',gap:12,paddingBottom:9,borderBottomWidth:1,borderColor:colors.ruleStrong},
  archiveHeading: {fontFamily:typography.latinDisplay,fontStyle:'italic',color:colors.text,fontSize:38,lineHeight:44},
  archiveLocal: {fontFamily:typography.body,fontSize:editorialType.metadata,color:colors.secondary},
  archive: {flexDirection:'row',gap:24,paddingTop:16},
  archivePhone: {gap:10},
  archiveLink: {flex:1,minWidth:0,minHeight:44},
  archivePhoto: {overflow:'hidden'},
  archiveLabel: {fontFamily:typography.body,fontSize:21,lineHeight:27,color:colors.text,paddingTop:6},
  archiveLabelPhone: {fontSize:16,lineHeight:21},
  entries: {borderTopWidth:1,borderColor:colors.ruleStrong,marginTop:8},
  entriesWide: {flex:1,minWidth:0,marginTop:53},
  entry: {minHeight:64,borderBottomWidth:1,borderColor:colors.border,paddingVertical:18,flexDirection:'row',
    alignItems:'center',justifyContent:'space-between',gap:14},
  entryCopy: {flex:1,minWidth:0,gap:4},
  entryIndex: {fontFamily:typography.latinDisplay,fontStyle:'italic',fontSize:22,color:colors.accent,minWidth:30},
  entryTitle: {fontFamily:typography.body,fontSize:24,lineHeight:30,color:colors.text},
  entryDescription: {fontFamily:typography.body,fontSize:editorialType.control,lineHeight:21,color:colors.secondary},
  entryArrow: {color:colors.accent,fontSize:19,paddingHorizontal:8},
});
