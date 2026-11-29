import {catalogue} from '../../content/catalogue';
import type {Locale, SearchQuery} from '../../domain/contracts';
import {favoriteCopy} from '../../i18n/favorites';
import {findText} from '../../i18n/find';
import type {UiKey} from '../../i18n/keys';
import {lib} from '../../i18n/library';
import {recipeCategoryText} from '../../i18n/recipe-categories';
import {t} from '../../i18n/ui';

export function selectedDiscoveryFilters(locale: Locale, query: SearchQuery) {
  const descriptors = {
    bases: (value: string) => t(locale, `base.${value}` as UiKey),
    flavours: (value: string) => t(locale, `flavour.${value}` as UiKey),
    tastes: (value: string) => t(locale, `taste.${value}` as UiKey),
    strengths: (value: string) => t(locale, `strength.${value}` as UiKey),
    approachability: (value: string) => t(locale,`approach.${value}` as UiKey),
    excluded: (value: string) => `− ${t(locale, `${value === 'egg' || value === 'dairy' ? 'exclude' : 'base'}.${value}` as UiKey)}`,
    ingredientIds: (value: string) => catalogue.ingredients.find(item=>item.id===value)?.name[locale] ?? value,
    excludedIngredientIds: (value: string) => `− ${catalogue.ingredients.find(item=>item.id===value)?.name[locale] ?? value}`,
    methods: (value: string) => findText(locale, `method_${value}` as Parameters<typeof findText>[1]),
    brandIds: (value: string) => catalogue.brands.find(item=>item.id===value)?.name ?? value,
  };
  const filters = (Object.keys(descriptors) as (keyof typeof descriptors)[]).flatMap(key =>
    (query[key] ?? []).map(value => ({
      key: `${key}:${value}`,
      label: descriptors[key](value),
      next: {...query, [key]: (query[key] as string[]).filter(candidate => candidate !== value)},
    })));
  if (query.recipeCategory) filters.push({key:'category', label:recipeCategoryText(locale,query.recipeCategory),next:{...query,recipeCategory:undefined}});
  if (query.collection) filters.push({key:'collection',label:favoriteCopy(locale).japan,next:{...query,collection:undefined}});
  if (query.preparationDisclosed) filters.push({key:'preparation',label:lib(locale,'documented'),next:{...query,preparationDisclosed:undefined}});
  return filters;
}
