import React from 'react';
import {StyleSheet,Text,View} from 'react-native';
import type {Bottle} from '../../../domain/bottles/types';
import {bottleDisplayName} from '../../../domain/bottles/format';
import type {Locale,MeasureUnit,UnitPreference} from '../../../domain/contracts';
import type {BottleComparisonRecipePreview as RecipePreview} from '../../../domain/lab/bottleComparison';
import type {LabIngredient} from '../../../domain/lab/types';
import {formatAmount} from '../../../domain/search';
import {bottleControlsText} from '../../../i18n/bottle-controls';
import {comparisonEvidenceText} from '../../../i18n/comparison-evidence';
import {colors} from '../../../theme/tokens';
import {ws} from '../ui';
import {ComparisonCell, ComparisonRow, ComparisonTable, comparisonType as tableText} from '../ComparisonTable';

function amountLabel(ingredient:LabIngredient,unit:UnitPreference):string {
  const value=ingredient.amount.trim()===''?null:Number(ingredient.amount);
  if(value===null||!Number.isFinite(value))return [ingredient.amount,ingredient.unit].filter(Boolean).join(' ');
  const knownUnits:readonly MeasureUnit[]=['ml','oz','g','tsp','tbsp','pinch','bunch','barspoon','dash','drop','spray','piece','top','part'];
  if(!knownUnits.includes(ingredient.unit as MeasureUnit))return `${ingredient.amount} ${ingredient.unit}`;
  const displayed=formatAmount(value,ingredient.unit as MeasureUnit,unit);
  return `${displayed.amount} ${displayed.unit}`;
}

export function BottleComparisonRecipePreview({preview,selected,locale,unit}:{
  preview:RecipePreview;
  selected:Bottle[];
  locale:Locale;
  unit:UnitPreference;
}){
  const p=(key:Parameters<typeof comparisonEvidenceText>[1])=>comparisonEvidenceText(locale,key);
  const columns=[
    {key:'source',title:p('sourceColumn'),subtitle:'',ingredients:preview.source.ingredients,source:true},
    ...preview.versions.map(version=>{
      const bottle=selected.find(item=>item.id===version.bottleId);
      return {key:version.bottleId,title:bottle?bottleDisplayName(bottle,locale):version.name,subtitle:bottle&&bottleDisplayName(bottle,locale)!==version.name?`${bottleControlsText(locale,'originalName')}: ${version.name}`:'',ingredients:version.ingredients,source:false};
    }),
  ];
  return <View style={styles.wrap}>
    <ComparisonTable label={p('ingredients')} scrollHint={p('scrollHint')} columns={columns.length}>
      <ComparisonRow>{columns.map(column=><ComparisonCell key={column.key} header>
        <Text style={tableText.title}>{column.title}</Text>
        {!!column.subtitle&&<Text style={tableText.label}>{column.subtitle}</Text>}
      </ComparisonCell>)}</ComparisonRow>
      {preview.source.ingredients.map((_,row)=><ComparisonRow key={row}>{columns.map(column=>{
        const ingredient=column.ingredients[row]!;
        const changed=!column.source&&row===preview.targetIngredientIndex;
        const bottle=changed?selected.find(item=>item.id===column.key):undefined;
        const name=bottle?bottleDisplayName(bottle,locale):ingredient.name;
        return <ComparisonCell key={column.key} style={row===preview.targetIngredientIndex&&tableText.change}>
          <Text style={tableText.number}>{amountLabel(ingredient,unit)}</Text>
          <Text style={tableText.value}>{name}</Text>
          <Text style={[tableText.label,changed&&tableText.changeText]}>{changed?p('changedRow'):p('unchangedRow')}</Text>
        </ComparisonCell>;
      })}</ComparisonRow>)}
    </ComparisonTable>
    <View style={styles.method}>
      <Text style={tableText.title}>{p('methodTitle')}</Text>
      <Text style={ws.muted}>{p('methodBody')}</Text>
      <Text style={tableText.value}>{preview.source.method}</Text>
    </View>
  </View>;
}

const styles=StyleSheet.create({
  wrap:{gap:10},
  method:{gap:7,paddingVertical:12,borderTopWidth:1,borderColor:colors.border},
});
