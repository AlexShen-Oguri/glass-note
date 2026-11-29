import type {Catalogue} from '../contracts';
import {recipeVersionBelongsTo} from '../recipe-version';

const DAY_MS = 86_400_000;
const firstEdition = Date.UTC(2026, 10, 24) / DAY_MS;

/** Turn a local calendar date into a day index without counting DST hours. */
export function localCalendarDay(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

export function dailyCoverId<T>(pool: readonly T[], day: number, eligible?: (entry: T) => boolean): T | undefined {
  const candidates = eligible ? pool.filter(eligible) : pool;
  if (!candidates.length) return undefined;
  const offset = day - firstEdition;
  return candidates[((offset % candidates.length) + candidates.length) % candidates.length];
}

/** Resolve one edition from the catalogue and the set of available cover photos. */
export function resolveDailyCover<Id extends string>(
  pool: readonly Id[],
  day: number,
  catalogue: Pick<Catalogue, 'cocktails' | 'versions'>,
  hasCoverPhotos: (id: Id) => boolean,
) {
  const cocktailsById = new Map(catalogue.cocktails.map(cocktail => [cocktail.id, cocktail]));
  const versionsById = new Map(catalogue.versions.map(version => [version.id, version]));
  const coverId = dailyCoverId(pool, day, id => {
    const cocktail = cocktailsById.get(id);
    const version = cocktail && versionsById.get(cocktail.defaultVersionId);
    return Boolean(cocktail && version && recipeVersionBelongsTo(version, cocktail) && hasCoverPhotos(id));
  });
  return coverId === undefined ? undefined : {coverId, cover: cocktailsById.get(coverId)!};
}
