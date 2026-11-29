import React from 'react';
import {KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {useApp} from '../../platform/AppProvider';
import {t} from '../../i18n/ui';
import {colors, editorialLayout, editorialPill, editorialType, radii, typography} from '../../theme/tokens';
import {serif} from '../discovery/components';
import {ProfessionalLinks} from '../navigation/ProfessionalLinks';
import {Heading, PageHeader} from '../navigation/Heading';
import {Button, type ButtonProps} from './controls';

export function Workspace({section, latinTitle, title, subtitle, children}: {
  section: 'lab' | 'topics' | 'bottles';
  latinTitle: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const app=useApp();
  const goBack=()=>router.canGoBack()?router.back():router.replace('/professional' as never);
  return <SafeAreaView style={{flex:1,backgroundColor:'transparent'}} edges={[]}>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={ws.page}>
      <View style={ws.container}>
        <View style={ws.nav}>
          <Action label={'← '+t(app.locale,'back')} onPress={goBack} quiet/>
          <ProfessionalLinks locale={app.locale} variant="nav" selected={section} includeIngredients/>
        </View>
        <PageHeader latinTitle={latinTitle} localTitle={title} subtitle={subtitle} locale={app.locale} compact/>
        {children}
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
export function Action({pill, style, ...props}: Omit<ButtonProps, 'labelStyle'>) {
  return <Button pill={pill ?? true} {...props} style={pill===undefined ? [ws.actionHeight, style] : style} />;
}
export function Field({label,value,onChange,multiline=false,placeholder,maxLength=20000}: {label:string;value:string;onChange:(text:string)=>void;multiline?:boolean;placeholder?:string;maxLength?:number}) {
  const [focused,setFocused]=React.useState(false);
  return <View style={ws.field}><Text style={ws.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChange} multiline={multiline} placeholder={placeholder} placeholderTextColor={colors.muted} maxLength={maxLength} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} style={[ws.input,multiline&&ws.multiline,focused&&{borderColor:colors.accent,borderWidth:2}]} /></View>;
}
export function Panel({title,children}: {title?:string;children:React.ReactNode}) {
  return <View style={ws.panel}>{title&&<Heading level={2} style={ws.heading}>{title}</Heading>}{children}</View>;
}
export function Fold({title,children,initial=false}: {title:string;children:React.ReactNode;initial?:boolean}) {
  const [open,setOpen]=React.useState(initial);
  return <View style={ws.fold}><Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{expanded:open}} {...(Platform.OS==='web'?{'aria-expanded':open}:{})} onPress={()=>setOpen(!open)} style={ws.foldButton}><Text style={[ws.label,{flex:1,color:colors.text,fontSize:editorialType.control}]}>{title}</Text><Text style={[ws.muted, {fontSize:editorialType.control}]}>{open?'−':'＋'}</Text></Pressable>{open&&<View style={{gap:14,paddingBottom:14}}>{children}</View>}</View>;
}
export const ws=StyleSheet.create({
  page:{paddingHorizontal:editorialLayout.gutter.phone,paddingTop:0,paddingBottom:100},container:{width:'100%',maxWidth:1180,alignSelf:'center',gap:20},
  nav:{flexDirection:'row',gap:4,borderBottomWidth:1,borderColor:colors.border,paddingBottom:8,alignItems:'center'},row:{flexDirection:'row',flexWrap:'wrap',gap:10,alignItems:'center'},
  kicker:{fontSize:editorialType.metadata,letterSpacing:0.75,color:colors.muted},
  actionHeight:{height:undefined,minHeight:editorialLayout.touchTarget,paddingVertical:7},
  heading:{fontFamily:serif,fontSize:23,lineHeight:30,color:colors.text},body:{fontFamily:typography.body,fontSize:editorialType.body,lineHeight:24,color:colors.secondary},muted:{fontSize:editorialType.metadata,lineHeight:21,color:colors.muted},
  panel:{backgroundColor:'transparent',paddingVertical:24,paddingHorizontal:0,borderRadius:0,borderTopWidth:1,borderBottomWidth:1,borderColor:colors.border,gap:18},
  action:{minHeight:44,paddingVertical:12,paddingHorizontal:16,borderRadius:radii.pill,borderWidth:1,borderColor:colors.controlBorder,backgroundColor:'transparent',justifyContent:'center',alignItems:'center',flexShrink:1},
  quiet:{backgroundColor:'transparent',borderColor:'transparent',paddingHorizontal:10},selected:{borderColor:colors.accent,backgroundColor:colors.accentSoft},actionText:{fontSize:editorialType.control,lineHeight:21,fontWeight:'600',color:colors.accent,textAlign:'center'},
  field:{gap:7,flexShrink:1,minWidth:0},label:{color:colors.secondary,fontSize:editorialType.dataLabel,lineHeight:21,fontWeight:'600'},input:{fontFamily:typography.body,minHeight:46,borderBottomWidth:1,borderColor:colors.controlBorder,borderRadius:0,paddingHorizontal:0,paddingVertical:12,color:colors.text,backgroundColor:colors.background,fontSize:16,lineHeight:22},
  multiline:{minHeight:100,textAlignVertical:'top'},fold:{borderTopWidth:1,borderColor:colors.border},foldButton:{minHeight:50,flexDirection:'row',alignItems:'center',gap:10},
  summary:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:24,paddingVertical:8},
  statisticValue:{fontSize:42,lineHeight:48},
  indexRow:{flexWrap:'wrap',paddingVertical:18},
  indexCopy:{flexGrow:1,flexBasis:260,minWidth:0,gap:5},
  indexActions:{flexGrow:1,flexBasis:250,flexDirection:'row',alignItems:'stretch',gap:8},
  actionGroup:{flexDirection:'row',flexWrap:'wrap',alignItems:'stretch',gap:10},groupAction:{flex:1,minWidth:44,paddingHorizontal:editorialPill.button.paddingHorizontal},
  twoCol:{flexDirection:'row',flexWrap:'wrap',gap:14},column:{flexGrow:1,flexBasis:260,minWidth:0,gap:14},error:{color:colors.danger,fontSize:13,lineHeight:21},
});
