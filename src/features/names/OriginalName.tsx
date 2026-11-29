import React from 'react';
import {Text, type TextProps} from 'react-native';
import type {Cocktail, Locale} from '../../domain/contracts';
import type {MakingRecipe} from '../../domain/making/types';
import type {Bottle} from '../../domain/bottles/types';
import {bottleDisplayName} from '../../domain/bottles/format';
import {recipeDisplayCocktail} from '../../content/localization/display';
import {colors, editorialType, typography} from '../../theme/tokens';
import {Heading} from '../navigation/Heading';

export function OriginalName({name, original, numberOfLines, editorial = false}: {name: string; original?: string; numberOfLines?: number; editorial?: boolean}) {
  const same = original?.normalize('NFKC').trim().toLowerCase() === name.normalize('NFKC').trim().toLowerCase();
  return !original || same ? null : <Text numberOfLines={numberOfLines} style={{color: colors.secondary, fontSize: editorialType.control, lineHeight: 20, marginTop: 4, flexShrink: 1, ...(editorial ? {fontStyle: 'italic'} : {})}}>{original}</Text>;
}

export function CocktailOriginalName({cocktail, recipe, locale, numberOfLines, editorial}: {cocktail?: Cocktail; recipe?: MakingRecipe; locale: Locale; numberOfLines?: number; editorial?: boolean}) {
  const item = cocktail ?? (recipe ? recipeDisplayCocktail(recipe) : undefined);
  return item ? <OriginalName name={item.name[locale]} original={item.originalName} numberOfLines={numberOfLines} editorial={editorial} /> : null;
}

export function DrinkName({cocktail, recipe, locale, level, children, ...props}: TextProps & {
  cocktail?: Cocktail; recipe?: MakingRecipe; locale: Locale; level?: 2 | 3;
}) {
  const item = cocktail ?? (recipe ? recipeDisplayCocktail(recipe) : undefined);
  const name = item?.name[locale] ?? item?.name.en;
  const original = item?.originalName;
  const distinct = original && name && original.normalize('NFKC').trim().toLowerCase() !== name.normalize('NFKC').trim().toLowerCase();
  const text = <>{children ?? name}{distinct ? <Text style={{fontFamily:typography.latinDisplay,fontStyle:'italic',fontSize:editorialType.control,color:colors.secondary}}>{'\u2003'}{original}</Text> : null}</>;
  return level ? <Heading level={level} {...props}>{text}</Heading> : <Text {...props}>{text}</Text>;
}

export function BottleOriginalName({bottle, locale}: {bottle: Bottle; locale: Locale}) {
  return <OriginalName name={bottleDisplayName(bottle, locale)} original={bottleDisplayName(bottle)} />;
}
