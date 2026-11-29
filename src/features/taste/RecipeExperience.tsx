import React from 'react';
import {router} from 'expo-router';
import type {Locale} from '../../domain/contracts';
import {recipeFingerprint} from '../../domain/making';
import type {MakingRecipe} from '../../domain/making/types';
import {tm} from '../../i18n/taste';
import {recipeActionsText} from '../../i18n/recipe-actions';
import {useTaste} from '../../platform/TasteProvider';
import {Action} from './ui';
import {Button} from '../workspace/controls';
import {editorialTextAction} from '../../theme/tokens';

export function RecipeExperience({recipe,locale,listId,text}:{recipe:MakingRecipe;locale:Locale;listId?:string;text?:boolean}){
  const taste=useTaste();
  const open=()=>{
    const fingerprint=recipeFingerprint(recipe);
    const entry=[...taste.savedState.entries].reverse()
      .filter(item=>item.recipe.version.id===recipe.version.id&&recipeFingerprint(item.recipe)===fingerprint)
      .sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt))[0];
    router.push({pathname:'/taste',params:entry?{entry:entry.id}:{version:recipe.version.id,...(listId?{list:listId}:{})}});
  };
  const label = tm(locale, 'recordTaste');
  const props = {disabled: !taste.hydrated && !taste.error, onPress: open};
  return text ? <Button {...props} label={recipeActionsText(locale,'tasteNote')} accessibilityLabel={label}
    style={editorialTextAction.button} labelStyle={editorialTextAction.label} /> : <Action {...props} label={label} quiet />;
}
