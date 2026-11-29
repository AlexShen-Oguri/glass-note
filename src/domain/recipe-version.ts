import type {Cocktail, RecipeVersion} from './contracts';

export function recipeVersionBelongsTo(
  version: Pick<RecipeVersion, 'id' | 'cocktailId'>,
  cocktail: Pick<Cocktail, 'id' | 'versionIds'>,
): boolean {
  return version.cocktailId === cocktail.id && cocktail.versionIds.includes(version.id);
}
