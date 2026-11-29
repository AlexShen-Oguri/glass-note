import React from 'react';
import {Pressable,StyleSheet,Text,useWindowDimensions,View} from 'react-native';
import type {Bottle} from '../../../domain/bottles/types';
import {bottleDisplayName} from '../../../domain/bottles/format';
import type {Locale} from '../../../domain/contracts';
import {bottleFamilyName,bottleProfileLabel} from '../../../i18n/bottle-categories';
import {bottleComparisonText} from '../../../i18n/bottle-comparison';
import {bottleControlsText} from '../../../i18n/bottle-controls';
import {bottleMarketSummary} from '../../../i18n/bottle-market';
import {workText} from '../../../i18n/workspace';
import {colors,radii,typography} from '../../../theme/tokens';
import {BottlePhoto} from '../BottlePhoto';
import {ComparisonCell, ComparisonRow, ComparisonTable, comparisonType as tableText} from '../ComparisonTable';

type Props={
  selected:Bottle[];
  locale:Locale;
  disabled?:boolean;
  onRemove:(id:string)=>void;
};

export function BottleComparisonTable({selected,locale,disabled=false,onRemove}:Props){
  const {width}=useWindowDimensions();
  const wide=width>=720;
  const c=(key:Parameters<typeof bottleComparisonText>[1])=>bottleComparisonText(locale,key);
  const w=(key:Parameters<typeof workText>[1])=>workText(locale,key);

  return <View style={styles.root}>
    <ComparisonTable label={c('tableLabel')} scrollHint={c('scrollHint')} columns={selected.length}>
      <ComparisonRow>
        {selected.map((bottle,index)=><ComparisonCell key={bottle.id} header>
          <View style={styles.headerTop}>
            <Text style={styles.columnNumber}>{index+1}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${c('remove')} ${bottleDisplayName(bottle,locale)}`}
              accessibilityState={{disabled}}
              disabled={disabled}
              hitSlop={8}
              onPress={()=>onRemove(bottle.id)}
              style={({pressed})=>[styles.remove,disabled&&styles.disabled,pressed&&styles.pressed]}
            ><Text style={styles.removeText}>×</Text></Pressable>
          </View>
          <View style={styles.photo}><BottlePhoto bottle={bottle} locale={locale} size={wide?'compare':'chooser'}/></View>
          <Text style={tableText.label}>{bottle.brandName}</Text>
          <Text style={tableText.title}>{bottleDisplayName(bottle,locale)}</Text>
          {bottleDisplayName(bottle,locale)!==bottleDisplayName(bottle)&&<Text style={tableText.label}>{bottleControlsText(locale,'originalName')}: {bottleDisplayName(bottle)}</Text>}
        </ComparisonCell>)}
      </ComparisonRow>
      {selected.length>=2&&<>
        <BottleRow label={w('abv')} selected={selected}>{bottle=><Text style={tableText.number}>{bottle.abv===null?w('unknown'):`${bottle.abv}%`}</Text>}</BottleRow>
        <BottleRow label={c('family')} selected={selected}>{bottle=><Text style={tableText.value}>{bottleFamilyName(bottle.family,locale)}</Text>}</BottleRow>
        <BottleRow label={c('profile')} selected={selected}>{bottle=><View style={styles.valueGroup}><Text style={tableText.label}>{bottleProfileLabel(bottle.profileBasis,locale)}</Text><Text style={tableText.value}>{bottle.profile[locale]}</Text></View>}</BottleRow>
        <BottleRow label={w('market')} selected={selected}>{bottle=><Text style={tableText.value}>{/unspecified|not specified/i.test(bottle.market)?w('marketUnspecified'):bottleMarketSummary(bottle,locale)}</Text>}</BottleRow>
      </>}
    </ComparisonTable>
    {selected.length>=2&&<Text style={styles.scope}>{w('abvScope')}</Text>}
  </View>;
}

function BottleRow({label,selected,children}:{label:string;selected:Bottle[];children:(bottle:Bottle)=>React.ReactNode}){
  return <ComparisonRow label={label}>{selected.map(bottle=><ComparisonCell key={bottle.id}>{children(bottle)}</ComparisonCell>)}</ComparisonRow>;
}

const styles=StyleSheet.create({
  root:{gap:10},
  headerTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  columnNumber:{color:colors.text,fontFamily:typography.latinDisplay,fontSize:28,lineHeight:34},
  remove:{width:44,height:44,borderRadius:radii.pill,borderWidth:1,borderColor:colors.controlBorder,alignItems:'center',justifyContent:'center'},
  removeText:{color:colors.accent,fontSize:20,lineHeight:24},
  disabled:{opacity:0.4},
  pressed:{opacity:0.7},
  photo:{alignItems:'center',width:'100%'},
  valueGroup:{gap:5},
  scope:{color:colors.muted,fontSize:13,lineHeight:20},
});
