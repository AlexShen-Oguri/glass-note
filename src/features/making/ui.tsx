import {editorialType} from '../../theme/tokens';
import React, {useState} from 'react';
import {Pressable, Text, View, type StyleProp, type TextStyle, type ViewStyle} from 'react-native';
import type {Locale} from '../../domain/contracts';
import type {MakingKey} from '../../i18n/making';
import {persistenceText} from '../../i18n/local-persistence';
import {makingStyles as s} from './styles';

export type MakingCopy = (key:MakingKey, values?:Record<string,string|number>)=>string;

export function Action({label, accessibilityLabel, singleLine, labelStyle, onPress, primary, selected, danger, disabled, style}: {label:string;accessibilityLabel?:string;singleLine?:boolean;labelStyle?:StyleProp<TextStyle>;onPress:()=>void;primary?:boolean;selected?:boolean;danger?:boolean;disabled?:boolean;style?:StyleProp<ViewStyle>}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{disabled,selected}} disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,primary&&s.buttonPrimary,selected&&s.buttonSelected,danger&&s.buttonDanger,style,disabled&&s.disabled,pressed&&s.pressed]}><Text numberOfLines={singleLine ? 1 : undefined} style={[s.buttonText,{textAlign:'center'},primary&&s.buttonPrimaryText,danger&&s.buttonDangerText,labelStyle]}>{label}</Text></Pressable>;
}

export function Disclosure({title, children, initial = false, editorial = false}: {title:string;children:React.ReactNode;initial?:boolean;editorial?:boolean}) {
  const [open,setOpen]=useState(initial);
  return <View style={s.disclosure}><Pressable accessibilityRole="button" accessibilityLabel={title} aria-expanded={open} onPress={()=>setOpen(value=>!value)} style={({pressed})=>[s.disclosureButton,pressed&&s.pressed]}><Text style={[s.strong, editorial && {fontSize:editorialType.control}]}>{title}</Text><Text style={[s.buttonText, editorial && {fontSize:editorialType.control}]}>{open?'−':'+'}</Text></Pressable>{open?children:null}</View>;
}

export function PersistenceNotice({kind, retrying, onRetry, copy, locale}: {kind:'read'|'write';retrying:boolean;onRetry:()=>void;copy:MakingCopy;locale:Locale}) {
  return <View accessibilityRole="alert" style={[s.panel,kind==='read'?s.errorPanel:s.warningPanel]}><Text style={s.strong}>{copy(kind==='read'?'storageReadError':'storageWriteError')}</Text><Action label={retrying?persistenceText(locale,'retrying'):copy('retry')} disabled={retrying} onPress={onRetry}/></View>;
}
