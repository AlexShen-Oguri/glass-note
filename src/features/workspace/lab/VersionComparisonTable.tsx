import React from 'react';
import {linkedBottleDisplay} from '../../../content/localization/display';
import {BottleOriginalName} from '../../names/OriginalName';
import {Text,View} from 'react-native';
import type {Locale,UnitPreference} from '../../../domain/contracts';
import type {LabIngredient,LabVersion} from '../../../domain/lab/types';
import {displayLabAmount} from '../../../domain/lab/measure';
import {alignLabIngredients} from '../../../domain/search/lab-comparison';
import {catalogue} from '../../../content/catalogue';
import {labComparisonText} from '../../../i18n/lab-comparison';
import {labText} from '../../../i18n/lab';
import {colors, typography} from '../../../theme/tokens';
import {ComparisonCell, ComparisonRow, ComparisonTable, comparisonType as tableText} from '../ComparisonTable';

export function VersionComparisonTable({versions,locale,unit}:{versions:LabVersion[];locale:Locale;unit:UnitPreference}){
  const c=(key:Parameters<typeof labComparisonText>[1])=>labComparisonText(locale,key);
  const l=(key:Parameters<typeof labText>[1])=>labText(locale,key);
  const rows=alignLabIngredients(versions);

  return <ComparisonTable label={c('tableLabel')} scrollHint={c('scrollHint')} columns={versions.length}>
    <ComparisonRow>{versions.map((version,index)=><ComparisonCell key={version.id} header>
      <Text style={{fontFamily:typography.latinDisplay,fontSize:25,lineHeight:29,color:colors.text}}>{index+1}</Text>
      <Text style={tableText.title}>{version.name||`v${index+1}`}</Text>
    </ComparisonCell>)}</ComparisonRow>
    {rows.map((row,index)=><ComparisonRow key={row.key} label={`${index+1}. ${catalogue.ingredients.find(item=>item.id===row.cells.find(Boolean)?.ingredientId)?.name[locale]||row.label||c('unnamedIngredient')}`}>
      {row.cells.map((ingredient,column)=><ComparisonCell key={versions[column]!.id}>
        <IngredientValue ingredient={ingredient} locale={locale} unit={unit}/>
      </ComparisonCell>)}
    </ComparisonRow>)}
    <ComparisonRow label={l('method')}>
      {versions.map(version=><ComparisonCell key={version.id}><Text style={tableText.value}>{version.method||c('notRecorded')}</Text></ComparisonCell>)}
    </ComparisonRow>
    <ComparisonRow label={l('notes')}>
      {versions.map(version=><ComparisonCell key={version.id}><Text style={tableText.value}>{version.notes||c('notRecorded')}</Text></ComparisonCell>)}
    </ComparisonRow>
  </ComparisonTable>;
}

function IngredientValue({ingredient,locale,unit}:{ingredient:LabIngredient|null;locale:Locale;unit:UnitPreference}){
  const c=(key:Parameters<typeof labComparisonText>[1])=>labComparisonText(locale,key);
  if(!ingredient)return <Text style={tableText.label}>{c('notInVersion')}</Text>;
  const measure=displayLabAmount(ingredient.amount,ingredient.unit,unit);
  const {name,bottle}=linkedBottleDisplay(ingredient,locale);
  return <View style={{gap: 4}}>
    <Text style={tableText.value}>{name||c('unnamedIngredient')}</Text>
    {bottle ? <BottleOriginalName bottle={bottle} locale={locale} /> : null}
    <Text style={tableText.number}>{measure.amount||c('amountNotSet')}</Text>
    <Text style={tableText.label}>{measure.unit||c('unitNotSet')}</Text>
  </View>;
}
